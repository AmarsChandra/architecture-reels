// Mont-Saint-Michel — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { HR, rockR, surf, surfY, rockMesh, instBoxes, instPop, gableGeo, segBox, setSeg, gulls } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const M = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const GABLE = gableGeo();

  // ---------------- world: sands, sea, mainland ----------------
  const SAND = 0xe0d0ab;
  kit.plane(scene, [5000, 5000], SAND, [0, 0, 0]);
  // ripples, stones and seaweed so low shots over the sand have texture
  const rS = rng(3), rip = [], weed = [];
  for (let n = 0; n < 2600; n++) {
    const a = rS() * 6.28, d = 150 + Math.pow(rS(), 0.8) * 650, x = Math.sin(a) * d, z = Math.cos(a) * d;
    if (z > 545) continue;
    rip.push({ p: [x, 0.04, z], s: [2 + rS() * 4, 0.08, 0.35 + rS() * 0.3], r: 0.3 + rS() * 0.4 });
    if (n % 4 === 0) weed.push({ p: [x + 3, 0.12, z + 2], s: [0.6 + rS(), 0.25, 0.6 + rS()], r: rS() * 3 });
  }
  instBoxes(scene, M(0xc9b88f), rip, false);
  instBoxes(scene, M(0x6f6a4a), weed, false);
  // tidal pools
  for (let n = 0; n < 26; n++) { const a = rS() * 6.28, d = 170 + rS() * 400; const p = kit.plane(scene, [8 + rS() * 20, 5 + rS() * 12], 0x9cc6d4, [Math.sin(a) * d, 0.03, Math.cos(a) * d]); p.rotation.z = rS() * 3; }

  // sea: a big plane whose leading edge (front, at +z) moves; foam line on the front
  const seaMat = M(P.water, { roughness: 0.3, metalness: 0.1, transparent: true, opacity: 0.93 });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), seaMat); sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; scene.add(sea);
  const foam = new THREE.Group(); scene.add(foam);
  const foamM = M(0xf6fbff);
  for (let n = 0; n < 60; n++) kit.box(foam, [60 + (n % 5) * 9, 0.18, 2.2 + (n % 3)], 0, [-1500 + n * 52, 0, -(n % 4) * 3], { material: foamM });
  const foam2 = new THREE.Group(); scene.add(foam2);
  for (let n = 0; n < 60; n++) kit.box(foam2, [40 + (n % 4) * 8, 0.14, 1.6], 0, [-1480 + n * 51, 0, -14 - (n % 3) * 4], { material: foamM });
  const tide = { front: -650, level: 0.25 };
  const chopL = [], rW = rng(12);
  for (let n = 0; n < 900; n++) { const a = rW() * 6.28, d = 140 + Math.pow(rW(), 0.7) * 560, x = Math.sin(a) * d, z = Math.cos(a) * d; if (z > 540) continue; chopL.push({ p: [x, 0, z], s: [3 + rW() * 5, 0.1, 0.5 + rW() * 0.5], r: rW() * 0.5 }); }
  const chop = new THREE.Group(); scene.add(chop); instBoxes(chop, M(0xd9eef6), chopL, false);

  // mainland (south): raised shore with a river channel (Couesnon) for the dam
  const LAND = 560, CH0 = -132, CH1 = -48;
  kit.box(scene, [2400, 6, 1600], 0x9ccf7a, [CH0 - 1200, 0, LAND + 800]);
  kit.box(scene, [2400, 6, 1600], 0x9ccf7a, [CH1 + 1200, 0, LAND + 800]);
  kit.box(scene, [CH1 - CH0, 1.5, 1600], 0x8fa58a, [(CH0 + CH1) / 2, 0, LAND + 800]);
  kit.box(scene, [CH1 - CH0, 0.2, 1600], P.water, [(CH0 + CH1) / 2, 4.3, LAND + 812], { roughness: 0.3 });   // river held behind the dam
  const rF = rng(9);
  for (let n = 0; n < 70; n++) { const fx = -700 + (n % 14) * 100 + rF() * 20, fz = LAND + 40 + Math.floor(n / 14) * 70; if (fx > CH0 - 40 && fx < CH1 + 40) continue; kit.box(scene, [80, 0.1, 55], [0xb5d98f, 0x8cc26b, 0xd9cf7a, 0xa7c97e][n % 4], [fx, 6, fz]); }
  for (let n = 0; n < 90; n++) { const x = -800 + rF() * 1600, z = LAND + 20 + rF() * 500; if (x > CH0 - 10 && x < CH1 + 10) continue; kit.tree(scene, [x, 6, z], 1.6 + rF() * 1.2); }
  const town = kit.city(scene, [60, LAND + 140, 520, LAND + 420], { seed: 21, minH: 6, maxH: 16, cell: 22, fill: 0.7 }); town.position.y = 6;
  // car park + shuttle stop on the mainland
  kit.box(scene, [120, 0.2, 60], 0x8b8f94, [90, 6, LAND + 60]);
  const rC = rng(14); for (let n = 0; n < 40; n++) kit.car(scene, [40 + (n % 10) * 10, 6.2, LAND + 40 + Math.floor(n / 10) * 12], P.cars[Math.floor(rC() * 7)], Math.PI / 2);

  // ---------------- the rock ----------------
  const rock = rockMesh(); scene.add(rock);
  // trees on the north-east slope (the real wood)
  const rT = rng(5);
  for (let n = 0; n < 46; n++) { const th = Math.PI * (0.55 + rT() * 0.35), y = 4 + rT() * 26; kit.tree(scene, surf(th, y, -1.5), 2.2 + rT() * 1.6); }
  // boulders at the foot
  for (let n = 0; n < 40; n++) { const th = rT() * 6.28; const b = kit.box(scene, [3 + rT() * 4, 2 + rT() * 2, 3 + rT() * 4], 0x7d786f, surf(th, 0, 4 + rT() * 8)); b.rotation.y = rT() * 3; }
  const gullUpd = gulls(scene, kit, 26, 4, rng); on(gullUpd);

  // ---------------- the church (origin = crossing on the summit) ----------------
  const STONE = M(0xb9b2a4), STONE2 = M(0xa49d8f), ROOF = M(0x4f5866, { roughness: 0.7 }), WIN = M(0x2f3a45, { roughness: 0.4 }), GOLD = M(0xf2c04a, { metalness: 0.6, roughness: 0.3, emissive: 0x8a5a00, emissiveIntensity: 0.3 });
  const church = new THREE.Group(); scene.add(church);
  const cBody = new THREE.Group(); church.add(cBody);
  kit.box(cBody, [34, 18, 13], 0, [-23, 0, 0], { material: STONE });                 // nave
  kit.box(cBody, [24, 18, 13], 0, [18, 0, 0], { material: STONE });                  // choir
  kit.box(cBody, [12, 18, 38], 0, [0, 0, 0], { material: STONE });                   // transept
  const apse = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 18, 10, 1, false, 0, Math.PI), STONE); apse.position.set(30, 9, 0); apse.rotation.y = 0; apse.castShadow = true; cBody.add(apse);
  const roof = (len, w, h, x, y, z, ry = 0) => { const m = new THREE.Mesh(GABLE, ROOF); m.scale.set(len, h, w); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; cBody.add(m); return m; };
  roof(34.6, 14, 7, -23, 18, 0); roof(24.6, 14, 7, 18, 18, 0); roof(39, 13, 7, 0, 18, 0, Math.PI / 2);
  for (let x = -38; x <= 28; x += 5) for (const z of [-6.6, 6.6]) {
    if (Math.abs(x) < 7) continue;
    kit.box(cBody, [1.6, 7, 0.3], 0, [x + 2.5, 6, z], { material: WIN });
    kit.box(cBody, [1.2, 17, 1.4], 0, [x, 0, z * 1.1], { material: STONE2 });           // pilasters / buttresses
  }
  for (const z of [-19.1, 19.1]) kit.box(cBody, [3, 9, 0.3], 0, [0, 5, z], { material: WIN });
  // west facade + tower + spire + statue
  kit.box(cBody, [2, 22, 15], 0, [-41, 0, 0], { material: STONE2 });
  kit.box(cBody, [12, 20, 12], 0, [0, 18, 0], { material: STONE });                  // crossing tower
  kit.box(cBody, [10.4, 9, 10.4], 0, [0, 37, 0], { material: STONE2 });              // belfry
  for (const s of [-1, 1]) for (const k of [-2.6, 0, 2.6]) { kit.box(cBody, [1.2, 5, 0.3], 0, [k, 39, s * 5.25], { material: WIN }); kit.box(cBody, [0.3, 5, 1.2], 0, [s * 5.25, 39, k], { material: WIN }); }
  kit.box(cBody, [12.4, 1, 12.4], 0, [0, 46, 0], { material: STONE });              // ledge (Gus perch)
  const spire = new THREE.Mesh(new THREE.ConeGeometry(4.6, 18, 8), M(0x5c6573, { roughness: 0.6 })); spire.position.set(0, 47 + 9, 0); spire.castShadow = true; cBody.add(spire);
  const statue = new THREE.Group(); statue.position.set(0, 65, 0); cBody.add(statue);
  const st1 = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2.6, 8), GOLD); st1.position.y = 1.3; statue.add(st1);
  const st2 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), GOLD); st2.position.y = 2.9; statue.add(st2);
  const st3 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 3.2, 0.15), GOLD); st3.position.set(0.5, 3.2, 0); st3.rotation.z = -0.4; statue.add(st3);
  const gusRoof = new THREE.Object3D(); gusRoof.position.set(-26, 25.1, 0); cBody.add(gusRoof);
  church.position.set(0, HR, 0);

  // crypts under the overhanging ends (grow up to the summit level -> platform)
  const crypts = [
    { x: -31, z: 0, w: 20, d: 15, y0: 52 }, { x: 24, z: 0, w: 18, d: 15, y0: 55 },
    { x: 0, z: -14, w: 14, d: 14, y0: 50 }, { x: 0, z: 14, w: 14, d: 14, y0: 58 },
  ].map(c => {
    const g = new THREE.Group(); g.position.set(c.x, c.y0, c.z); scene.add(g);
    const h = HR - c.y0;
    kit.box(g, [c.w, h, c.d], 0, [0, 0, 0], { material: STONE2 });
    for (let k = -1; k <= 1; k++) for (const s of [-1, 1]) {
      kit.box(g, [1.4, h * 0.25, 0.3], 0, [k * c.w * 0.3, h * 0.55, s * (c.d / 2 + 0.1)], { material: WIN });
      kit.box(g, [0.3, h * 0.25, 1.4], 0, [s * (c.w / 2 + 0.1), h * 0.55, k * c.d * 0.3], { material: WIN });
    }
    kit.box(g, [c.w + 1, 0.8, c.d + 1], 0, [0, h - 0.8, 0], { material: STONE });
    g.visible = false; return { g, ...c };
  });

  // ---------------- La Merveille (north face) ----------------
  const MX0 = -14, MX1 = 40, MXC = (MX0 + MX1) / 2, MW = MX1 - MX0, ZF = -42, ZB = -20, MD = ZB - ZF, MZC = (ZF + ZB) / 2;
  const LV = [50, 62, 74], LH = 12;
  const mWall = M(0xc2baa9, { transparent: true }), mWall2 = M(0xb0a898, { transparent: true });
  const plinth = new THREE.Group(); plinth.position.set(MXC, 18, MZC); scene.add(plinth);
  kit.box(plinth, [MW, LV[0] - 18, MD], 0, [0, 0, 0], { material: mWall2 });
  const levels = LV.map((y0, L) => {
    const g = new THREE.Group(); g.position.set(MXC, y0, MZC); scene.add(g);
    kit.box(g, [MW, LH, MD], 0, [0, 0, 0], { material: mWall });
    kit.box(g, [MW + 0.6, 0.6, MD + 0.6], 0, [0, LH - 0.6, 0], { material: mWall2 });
    // windows get bigger and more numerous with height: slits -> windows -> tall lancets
    const nW = [6, 10, 16][L], wH = [2.2, 5, 7.5][L], wW = [0.6, 1.6, 1.3][L];
    for (let k = 0; k < nW; k++) {
      const x = -MW / 2 + (k + 0.5) * MW / nW;
      kit.box(g, [wW, wH, 0.3], 0, [x, (LH - wH) / 2 + 0.6, -MD / 2 - 0.1], { material: WIN });
      kit.box(g, [0.3, wH, wW], 0, [MW / 2 + 0.1, (LH - wH) / 2 + 0.6, -MD / 2 + 3 + (k % 4) * 4.5], { material: WIN });
    }
    // interior: fat piers -> columns -> slender staggered cloister columns
    const inside = new THREE.Group(); g.add(inside); inside.visible = false;
    if (L === 0) for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) kit.box(inside, [3.4, LH - 1, 3.4], 0x8f8576, [-MW / 2 + 6 + i * 10.5, 0, -MD / 2 + 7 + j * 8]);
    if (L === 1) for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, LH - 1, 10), M(0x9d9383)); c.position.set(-MW / 2 + 4 + i * 6.6, (LH - 1) / 2, -MD / 2 + 7 + j * 8); inside.add(c); }
    if (L === 2) for (let i = 0; i < 22; i++) for (let j = 0; j < 3; j++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, LH - 1, 6), M(0xd9a48f)); c.position.set(-MW / 2 + 2.5 + i * 2.3 + (j % 2) * 1.15, (LH - 1) / 2, -MD / 2 + 5 + j * 5.5); inside.add(c); }
    if (L === 2) { const r = new THREE.Mesh(GABLE, ROOF); r.scale.set(MW + 1, 6, MD + 1); r.position.set(0, LH, 0); r.castShadow = true; g.add(r); g.userData.roof = r; }
    g.visible = false; return { g, inside };
  });
  const lvLbl = ['CELLARS', 'HALLS', 'CLOISTER'].map((s, L) => { const l = kit.label(scene, s, [MXC, LV[L] + LH / 2, ZF - 5], 4.4); l.visible = false; return l; });
  // flying-buttress "ghost" that has nothing to stand on
  const ghost = new THREE.Group(); scene.add(ghost); ghost.visible = false;
  const ghM = M(0xff5a3c, { transparent: true, opacity: 0.75, emissive: 0xff3a1c, emissiveIntensity: 0.3 });
  const ghArch = segBox(ghost, 1, 1, ghM); setSeg(ghArch, V3(0, 84, 0), V3(0, 66, -22), 1.8, 1.8);
  const ghPier = kit.box(ghost, [4, 28, 4], 0, [0, 38, -24], { material: ghM });
  ghost.position.set(MXC, 0, ZF);
  const warn = kit.label(scene, '!', [MXC, 92, ZF - 26], 14, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;
  // real buttresses built into the face
  const butts = [];
  for (let k = 0; k < 7; k++) { const g = new THREE.Group(); scene.add(g); const x = MX0 + 3 + k * (MW - 6) / 6; kit.box(g, [2.8, 48, 4], 0, [0, 0, 0], { material: STONE2 }); kit.box(g, [3.2, 2, 4.6], 0, [0, 47, 0.4], { material: STONE }); g.position.set(x, 40, ZF - 2); g.userData.x = x; g.visible = false; butts.push(g); }

  // ---------------- granite boats from the Chausey islands (north-west) ----------------
  const boats = [];
  for (let n = 0; n < 4; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [16, 2.6, 5.4], 0x7a5a3c, [0, -1.4, 0]);
    kit.box(g, [3, 1, 5.6], 0x6a4c32, [7.5, 0.8, 0]);
    kit.rod(g, [-1, 1, 0], [-1, 15, 0], 0.25, 0x5a4330);
    const sail = kit.box(g, [0.2, 10, 7], 0xf2ead8, [-1, 3.5, 0]); sail.rotation.y = 0.2;
    for (let b = 0; b < 4; b++) kit.box(g, [2.6, 1.8, 2.2], 0x8d877c, [-6 + b * 3 + (b > 1 ? 1.4 : 0), 1.2, (b % 2 - 0.5) * 2.4]);
    const crew = kit.person(g, [5, 1.2, 1.2], 1);
    { const p1 = V3(-185 - n * 16, 0, -150 - n * 30 + (n % 2) * 12); boats.push({ g, p0: p1.clone().add(V3(-95 - n * 10, 0, -85 - n * 6)), p1, d: n * 0.25 }); }
  }
  const isles = new THREE.Group(); scene.add(isles);
  for (let n = 0; n < 9; n++) { const r = new THREE.Mesh(new THREE.IcosahedronGeometry(14 + n * 2, 0), M(0x8b857a, { roughness: 0.95 })); r.scale.y = 0.45; r.position.set(-760 + (n % 3) * 45, 0, -720 + Math.floor(n / 3) * 40); r.castShadow = true; isles.add(r); }
  const lblGranite = kit.label(scene, 'CHAUSEY GRANITE', [0, 0, 0], 3.2); lblGranite.visible = false;

  // ---------------- treadwheel + ramp (west face) ----------------
  const WC = V3(-60, 58, 0), WR = 6;
  const WOOD = M(0x8a6340), WOOD2 = M(0x6d4c30);
  const wheelBase = new THREE.Group(); scene.add(wheelBase);
  kit.box(wheelBase, [26, 4, 14], 0, [-58, 48, 0], { material: STONE2 });                  // ledge
  kit.box(wheelBase, [4, 18, 14], 0, [-46, 52, 0], { material: STONE });                   // back wall
  kit.box(wheelBase, [26, 0.8, 15], 0, [-56, 66, 0], { material: WOOD2 });                  // roof
  const wheel = new THREE.Group(); wheel.position.copy(WC); scene.add(wheel);
  for (const z of [-2, 2]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(WR, 0.32, 6, 28), WOOD); ring.position.z = z; ring.castShadow = true; wheel.add(ring); }
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; const sl = kit.box(wheel, [0.5, 0.25, 4.2], 0, [Math.cos(a) * WR, Math.sin(a) * WR, 0], { material: WOOD2, center: true }); sl.rotation.z = a; }
  for (let k = 0; k < 8; k++) for (const z of [-2, 2]) { const sp = kit.box(wheel, [WR * 2, 0.3, 0.3], 0, [0, 0, z], { material: WOOD2, center: true }); sp.rotation.z = k / 8 * Math.PI; }
  kit.box(wheel, [0.8, 0.8, 6], 0, [0, 0, 0], { material: WOOD2, center: true });
  for (const z of [-3.2]) kit.box(wheelBase, [1, 9, 1], 0, [WC.x, 50, z], { material: WOOD2 });
  const walkers6 = [];
  for (let n = 0; n < 6; n++) walkers6.push(kit.person(scene, [WC.x - 1 + (n % 2) * 2, WC.y - WR + 0.4, -1.5 + Math.floor(n / 2) * 1.5], 1));
  // ramp down the west slope
  const RA = V3(-67, 50.5, 0), RB = V3(-150, 1, 0);
  const ramp = kit.box(wheelBase, [RA.distanceTo(RB), 0.8, 5], 0, [(RA.x + RB.x) / 2, (RA.y + RB.y) / 2, 0], { material: WOOD, center: true }); ramp.rotation.z = Math.atan2(RA.y - RB.y, RA.x - RB.x);
  for (let k = 1; k < 8; k++) { const p = RA.clone().lerp(RB, k / 8); const sy = surfY(p.x, p.z); if (p.y - sy > 1) kit.box(wheelBase, [0.8, p.y - sy + 1, 0.8], 0, [p.x, sy - 1, 2.2], { material: WOOD2 }); }
  const sledge = new THREE.Group(); scene.add(sledge);
  kit.box(sledge, [4, 0.6, 3], 0, [0, 0, 0], { material: WOOD2 }); kit.box(sledge, [3, 2.2, 2.4], 0x8d877c, [0, 0.6, 0]);
  const rope = segBox(scene, 1, 1, M(0x3b2f24));
  const lbl2t = kit.label(scene, '2 t', [0, 0, 0], 3.4); lbl2t.visible = false;
  const lblSix = kit.label(scene, '6 PEOPLE', [WC.x, WC.y + WR + 4.5, 0], 3); lblSix.visible = false;

  // ---------------- tide gauge (north-east foot) ----------------
  const GP = V3(118, 0, -112);
  const gauge = new THREE.Group(); gauge.position.copy(GP); scene.add(gauge);
  for (let k = 0; k < 8; k++) kit.box(gauge, [1, 2, 1], k % 2 ? 0xffffff : 0xe8402f, [0, k * 2, 0]);
  const lbl14 = kit.label(scene, '14 m', [GP.x, 20, GP.z], 4.4); lbl14.visible = false;
  const crowd = kit.crowd(scene, 120, [130, -245, 260, -160], 0, 3);
  crowd.forEach(p => { p.userData.x0 = p.position.x; p.userData.z0 = p.position.z; });

  // ---------------- causeway (1879), silt, bridge on stilts, dam ----------------
  const CZ0 = 128, CW = 11;
  const causeway = kit.box(scene, [CW, 6, LAND - CZ0], 0x9d968a, [0, 0, (CZ0 + LAND) / 2]);
  const cwRoad = kit.box(scene, [CW - 2, 0.15, LAND - CZ0], 0x4b4f55, [0, 6, (CZ0 + LAND) / 2]);
  causeway.visible = cwRoad.visible = false;
  const cwCars = []; for (let n = 0; n < 30; n++) cwCars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % 7], 0), lane: n % 2, z0: n * 14.5 });
  const lbl1879 = kit.label(scene, '1879', [0, 16, 215], 7); lbl1879.visible = false;
  const rM = rng(31), mounds = [];
  for (let n = 0; n < 60; n++) {
    const z = CZ0 + 10 + rM() * (LAND - CZ0 - 40), x = (rM() < 0.5 ? -1 : 1) * (CW / 2 + 4 + rM() * 70);
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), M(rM() < 0.6 ? 0x9cb36a : 0xcbb98d, { roughness: 1 }));
    m.position.set(x, 0, z); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    mounds.push({ m, s: [10 + rM() * 14, 2.2 + rM() * 2.5, 8 + rM() * 12], d: rM() * 0.6 });
  }
  for (let n = 0; n < 20; n++) { const th = (rM() - 0.5) * 1.6; const [x, , z] = surf(th, 0, 6 + rM() * 20); const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), M(0x9cb36a, { roughness: 1 })); m.position.set(x, 0, z); scene.add(m); mounds.push({ m, s: [14 + rM() * 10, 2.5 + rM() * 2, 10 + rM() * 10], d: rM() * 0.6 }); }
  // the bridge on stilts
  const bridge = new THREE.Group(); scene.add(bridge);
  const BZ0 = 120, DECK = 6;
  kit.box(bridge, [8, 0.8, LAND - BZ0], 0xcfc9bd, [0, DECK - 0.8, (BZ0 + LAND) / 2]);
  kit.box(bridge, [0.15, 1.1, LAND - BZ0], 0xe8e4dc, [-3.9, DECK, (BZ0 + LAND) / 2]); kit.box(bridge, [0.15, 1.1, LAND - BZ0], 0xe8e4dc, [3.9, DECK, (BZ0 + LAND) / 2]);
  const piles = [];
  for (let z = BZ0 + 6; z < LAND; z += 11) for (const x of [-2.6, 2.6]) piles.push({ p: [x, (DECK - 0.8) / 2 - 1, z], s: [0.5, DECK + 1.2, 0.5] });
  instBoxes(bridge, M(0x8e959c, { metalness: 0.4, roughness: 0.5 }), piles);
  bridge.visible = false;
  const bus = new THREE.Group(); scene.add(bus);
  kit.box(bus, [2.6, 3, 11], 0xf1e7cf, [0, 0, 0]); kit.box(bus, [2.7, 1.1, 10.4], 0x2d3a46, [0, 1.5, 0]); kit.box(bus, [2.7, 0.4, 11.1], 0x4f8fd6, [0, 0.4, 0]);
  bus.visible = false;
  const deckPeople = []; for (let n = 0; n < 24; n++) deckPeople.push({ p: kit.person(scene, [0, 0, 0], 1), x: (n % 2 ? -2.6 : 2.6), z0: n * 19, v: n % 3 ? 1.4 : -1.2 });
  const streaks = []; for (let n = 0; n < 50; n++) streaks.push({ m: kit.box(scene, [10 + (n % 4) * 3, 0.12, 0.6], 0, [0, 0, 0], { material: foamM }), z: 150 + (n * 47) % 380, x0: (n * 83) % 300 });
  // the dam on the Couesnon (8 gates)
  const dam = new THREE.Group(); scene.add(dam);
  const DZ = LAND + 3, DX0 = CH0, DX1 = CH1, gw = (DX1 - DX0) / 8;
  for (let k = 0; k <= 8; k++) { const x = DX0 + k * gw; kit.box(dam, [2.4, 11, 9], 0xcfcac0, [x, 0, DZ]); kit.box(dam, [2.8, 1.4, 9.4], 0xb8b2a6, [x, 11, DZ]); }
  kit.box(dam, [DX1 - DX0 + 3, 1, 4], 0xcfcac0, [(DX0 + DX1) / 2, 11.4, DZ + 2.5]);
  const gates = []; for (let k = 0; k < 8; k++) gates.push(kit.box(dam, [gw - 2.4, 6.2, 1], 0x5f6b74, [DX0 + (k + 0.5) * gw, 0, DZ - 1], { metalness: 0.3, roughness: 0.5 }));
  const jets = []; for (let n = 0; n < 96; n++) jets.push({ m: kit.box(scene, [1.1, 0.35, 9], 0, [0, 0, 0], { material: foamM }), k: n % 8, ph: (n * 0.137) % 1, dx: ((n * 7) % 5 - 2) * 0.8 });
  const flush = kit.box(scene, [DX1 - DX0, 0.3, 1], P.water, [(DX0 + DX1) / 2, 0, 0], { roughness: 0.3 }); flush.visible = false;
  const sandPush = []; for (let n = 0; n < 40; n++) sandPush.push({ m: kit.box(scene, [1.6, 0.8, 1.6], 0, [0, 0, 0], { material: M(0xcbb98d) }), k: n % 8, ph: (n * 0.29) % 1 });
  const lblGates = kit.label(scene, '8 GATES', [(DX0 + DX1) / 2, 21, DZ], 8); lblGates.visible = false;

  // ---------------- the village + ramparts (revealed at the end) ----------------
  const rV = rng(77), houses = [], hRoofs = [];
  for (let y = 4; y < 54; y += 5.5) for (let th = -0.35; th < 1.95; th += 0.07 + rV() * 0.05) {
    if (rV() < 0.25) continue;
    const r = rockR(th, y) - 1.5, x = Math.sin(th) * r, z = Math.cos(th) * r;
    if (Math.abs(x) < 9 && z > 0 && y < 10) continue;                      // keep the gate clear
    const w = 6 + rV() * 3, h = 7 + rV() * 4, d = 6;
    houses.push({ p: [x, y + h / 2 - 1.5, z], s: [w, h, d], r: th, pivotBottom: true });
    hRoofs.push({ p: [x, y + h - 1.5, z], s: [w, 3.2, d + 0.6], r: th });
  }
  const houseM = instBoxes(scene, M(0xd8cdb8), houses), roofM = instBoxes(scene, ROOF, hRoofs, true, GABLE);
  const ramp2 = [], towers = [];
  for (let th = -0.55; th < 2.1; th += 0.06) {
    const r = rockR(th, 2) + 2, x = Math.sin(th) * r, z = Math.cos(th) * r, seg = r * 0.065;
    if (Math.abs(x) < 9 && z > 0) continue;
    ramp2.push({ p: [x, 5, z], s: [seg, 10, 2.6], r: th, pivotBottom: true });
    if (Math.round((th + 0.55) / 0.06) % 6 === 0) towers.push({ p: [x, 7, z], s: [6, 14, 6], r: th, pivotBottom: true });
  }
  const wallM = instBoxes(scene, M(0xb3ab9b), ramp2), towerM = instBoxes(scene, M(0xa59d8d), towers, true, new THREE.CylinderGeometry(0.5, 0.55, 1, 10));
  const villageMeshes = [houseM, roofM, wallM, towerM];

  // ---------------- Gus + titles ----------------
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;
  const whoa = kit.bubble(scene, 'Whoaaa!', [WC.x + 2, WC.y + WR + 2.5, 3], 3); whoa.visible = false;
  const title = kit.label(scene, 'MONT-SAINT-MICHEL', [0, 200, 0], 26); title.visible = false;
  const sub = kit.label(scene, 'Normandy · France', [0, 162, 0], 16); sub.visible = false;
  const nxt = kit.bubble(scene, 'Next?', [0, 0, 0], 3); nxt.visible = false;
  const lbl92 = kit.label(scene, '92 m', [-40, 46, 150], 12); lbl92.visible = false;
  const rod92 = kit.box(scene, [1.2, HR, 1.2], 0xe8402f, [-26, 0, 150]); rod92.visible = false;
  const tick92 = kit.box(scene, [10, 0.8, 0.8], 0xe8402f, [-26, HR, 150]); tick92.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const boatPos = (b, t) => { const k = clamp((t - T0(10) - b.d) / (T1(11) - T0(10) + 0.5)); return b.p0.clone().lerp(b.p1, k); };
  const wheelAngle = t => { const a = Math.max(0, t - T0(12)), b = Math.max(0, t - (T0(13) + 1.0)); return -(a * 1.3 + b * 4.5); };

  // ---------------- timeline ----------------
  on(t => {
    focusSun(t >= T0(16) && t < T0(19) ? 0 : 0, t >= T0(16) && t < T0(19) ? 330 : 0);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // tide state per beat
    if (t < T0(1)) { tide.front = lerp(-262, -105, clamp(t / (T1(0) + 0.3))); tide.level = 0.25; }
    else if (t < T0(10)) { tide.front = -620; tide.level = 0.25; }
    else if (t < T0(14)) { tide.front = 2000; tide.level = 0.9; }
    else if (t < T0(15)) { tide.front = -560; tide.level = 0.25; }
    else if (t < T0(16)) { tide.front = lerp(-560, 2000, prog(t, T0(15) + 0.2, D(15) * 0.9, ease.in)); tide.level = 0.25 + 4.0 * prog(t, T0(15) + 0.8, D(15) - 0.6, ease.inOut); }
    else if (t < T0(17)) { tide.front = -300; tide.level = 0.25; }
    else if (t < T0(18)) { tide.front = 2000; tide.level = 1.6; }
    else if (t < T0(19)) { tide.front = -300; tide.level = 0.25; }
    else { tide.front = 2000; tide.level = 1.6; }
    const fr = Math.min(tide.front, LAND - 2);
    sea.position.set(0, tide.level, fr - 2500);
    const showFoam = tide.front < 500;
    foam.visible = foam2.visible = showFoam;
    foam.position.set(Math.sin(t * 1.7) * 6, tide.level + 0.05, fr - 1 + Math.sin(t * 3) * 1.5);
    foam2.position.set(-Math.sin(t * 1.3) * 8, tide.level + 0.04, fr - 2 + Math.cos(t * 2.3) * 2);

    // crowd on the sands: S0 hurries toward the rock; S14-S15 walking, flee as the water comes
    crowd.forEach((p, n) => {
      const on0 = t < T0(1), on14 = t >= T0(14) && t < T0(16) && tide.level < 1.2;
      p.visible = on0 || on14;
      const sp = on0 ? 3.2 + (n % 4) * 0.5 : (t > T0(15) + 0.6 ? 4 : 1.2);
      const tt = on0 ? t : t - T0(14);
      p.position.set(p.userData.x0 - tt * sp * 0.55, Math.abs(Math.sin(t * 10 + n)) * 0.18, p.userData.z0 + tt * sp * 0.85);
      p.rotation.y = 0.6;
    });

    // S1 church drops onto the summit; S2-S3 teeters; S4 settles on the crypts
    church.visible = t >= T0(1);
    const drop = prog(t, T0(1) + 0.15, 0.9, ease.in);
    church.position.y = HR + (1 - drop) * 90 + (t >= T0(1) + 1.05 ? Math.max(0, Math.sin((t - T0(1) - 1.05) * 14)) * 1.4 * Math.exp(-(t - T0(1) - 1.05) * 5) : 0);
    const teeter = t >= T0(1) + 1.2 && t < T0(4) + 2.0 ? (1 - prog(t, T0(4) + 1.0, 1.0)) : 0;
    church.rotation.z = teeter * Math.sin((t - T0(1)) * 4.2) * 0.055;
    church.rotation.x = teeter * Math.sin((t - T0(1)) * 3.1 + 1) * 0.03;
    crypts.forEach((c, n) => { const k = prog(t, T0(4) + 0.3 + n * 0.45, 0.7, ease.out); c.g.visible = k > 0.001; c.g.scale.y = Math.max(0.001, k); });
    vis(rod92, t, T0(3), T0(4)); { const k = Math.max(0.001, prog(t, T0(3), 0.8, ease.out)); rod92.scale.y = k; rod92.position.y = HR / 2 * k; }
    vis(tick92, t, T0(3) + 0.7, T0(4));
    vis(lbl92, t, T0(3) + 0.5, T0(4)); if (lbl92.visible) pop(lbl92, t, T0(3) + 0.5);

    // S6 Merveille rises level by level; S7 x-ray
    const mOn = t >= T0(6);
    plinth.visible = mOn; plinth.scale.y = Math.max(0.001, prog(t, T0(6), 0.6, ease.out));
    levels.forEach((l, L) => { const t0 = T0(6) + 0.5 + L * 0.9; l.g.visible = t >= t0; l.g.scale.y = Math.max(0.001, prog(t, t0, 0.7, ease.back)); });
    const xr = t >= T0(7) && t < T0(8) + 0.2 ? prog(t, T0(7), 0.45) * (1 - prog(t, T0(8) - 0.2, 0.4)) : 0;
    mWall.opacity = mWall2.opacity = 1 - 0.78 * xr; mWall.depthWrite = mWall2.depthWrite = xr < 0.4;
    levels.forEach((l, L) => { l.inside.visible = xr > 0.25; if (l.g.userData.roof) l.g.userData.roof.visible = xr < 0.4; });
    lvLbl.forEach((l, L) => { const a = T0(7) + 0.35 + L * 1.0; vis(l, t, a, T0(8)); if (l.visible) pop(l, t, a); });

    // S8 ghost flying buttress falls; S9 buttresses slam into the face
    ghost.visible = t >= T0(8) + 0.25 && t < T0(9);
    if (ghost.visible) {
      const f = Math.max(0, t - (T0(8) + 1.6));
      ghPier.position.y = 52 - 22 * f * f; ghPier.rotation.x = -f * 1.2;
    }
    vis(warn, t, T0(8) + 1.4, T0(9)); if (warn.visible) pop(warn, t, T0(8) + 1.4);
    butts.forEach((b, k) => { const a = T0(9) + 0.3 + k * 0.32; b.visible = t >= a; const kk = prog(t, a, 0.45, ease.back); b.position.z = ZF - 2 - (1 - kk) * 26; });

    // S10-S11 boats sail in with granite
    boats.forEach(b => { const on = t >= T0(10) && t < T0(12); b.g.visible = on; if (!on) return; const p = boatPos(b, t); b.g.position.set(p.x, tide.level + Math.sin(t * 2 + b.d * 9) * 0.25, p.z); const dir = b.p1.clone().sub(b.p0); b.g.rotation.y = Math.atan2(-dir.z, dir.x); b.g.rotation.z = Math.sin(t * 1.7 + b.d) * 0.04; });
    { const p = boatPos(boats[0], t); lblGranite.position.set(p.x, 20, p.z); vis(lblGranite, t, T0(11) + 0.4, T0(12)); if (lblGranite.visible) pop(lblGranite, t, T0(11) + 0.4); }
    isles.visible = t >= T0(10) && t < T0(12);

    // S12 treadwheel hauls the sledge; S13 Gus gets spun
    const wa = wheelAngle(t); wheel.rotation.z = wa;
    const su = prog(t, T0(12) + 0.2, D(12) + 1.2, ease.linear) * 0.92;
    const sp = RB.clone().lerp(RA, su); sp.y += 1.3;
    sledge.position.copy(sp); sledge.rotation.z = Math.atan2(RA.y - RB.y, RA.x - RB.x);
    setSeg(rope, sp.clone().add(V3(1.5, 1.5, 0)), V3(WC.x - 0.3, WC.y - 0.5, 0), 0.25, 0.25);
    lbl2t.position.set(sp.x, sp.y + 5.5, 0); vis(lbl2t, t, T0(12) + 0.8, T0(13)); if (lbl2t.visible) pop(lbl2t, t, T0(12) + 0.8);
    vis(lblSix, t, T0(12) + 3.2, T0(13)); if (lblSix.visible) pop(lblSix, t, T0(12) + 3.2);
    walkers6.forEach((p, n) => { p.position.y = WC.y - WR + 0.45 + Math.abs(Math.sin(t * 7 + n * 1.3)) * 0.2; p.rotation.y = Math.PI; p.rotation.z = t > T0(13) + 1.2 && t < T0(14) ? Math.sin(t * 6 + n) * 0.15 : 0; });

    // Gus: lands on the church (S2), spins in the wheel (S13), finale on the belfry ledge (S19-S20)
    let gOn = false;
    if (t >= T0(2) && t < T0(4)) {
      gOn = true; const k = prog(t, T0(2), 0.9, ease.out);
      const wp = gusRoof.getWorldPosition(V3(0, 0, 0)); church.updateMatrixWorld();
      gus.position.set(wp.x + lerp(-40, 0, k), wp.y + lerp(26, 0, k), wp.z + lerp(30, 0, k));
      gus.rotation.set(church.rotation.x, -0.6, church.rotation.z); gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(13) && t < T0(14)) {
      gOn = true; const k = prog(t, T0(13), 0.9, ease.out);
      if (t < T0(13) + 1.0) { gus.position.set(WC.x + lerp(14, 0, k), WC.y - WR + 0.9 + lerp(10, 0, k), lerp(14, 0, k)); gus.rotation.set(0, 0.4, 0); gus.userData.flap(t, k < 0.98); }
      else { const a = wa - wheelAngle(T0(13) + 1.0); gus.position.set(WC.x + Math.sin(a) * (WR - 1.4), WC.y - Math.cos(a) * (WR - 1.4), 0); gus.rotation.set(0, 0.3, a); gus.userData.flap(t, true); }
    } else if (t >= T0(19) + 1.2) {
      gOn = true; const k = prog(t, T0(19) + 1.2, 2.0, ease.out);
      const L = V3(4.6, HR + 47.05, 4.6);
      gus.position.set(L.x + lerp(-50, 0, k), L.y + lerp(30, 0, k), L.z + lerp(40, 0, k)); gus.rotation.set(0, 0.7 + (k > 0.98 ? Math.sin(t * 2) * 0.2 : 0), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    vis(whoa, t, T0(13) + 1.5, T0(14)); if (whoa.visible) pop(whoa, t, T0(13) + 1.5);

    // S15 tide gauge
    gauge.visible = t >= T0(14);
    wheelBase.visible = wheel.visible = sledge.visible = rope.visible = t >= T0(12); walkers6.forEach(p => (p.visible = t >= T0(12)));
    chop.visible = tide.front > 1000; chop.position.set(Math.sin(t * 1.1) * 22, tide.level + 0.05, Math.cos(t * 0.8) * 10);
    vis(lbl14, t, T0(15) + 1.0, T0(16)); if (lbl14.visible) pop(lbl14, t, T0(15) + 1.0);

    // S16 causeway + cars + silt; S17 bridge replaces it; S18 dam flushes the sand
    const cwOn = t >= T0(16) && t < T0(17) + 1.2;
    causeway.visible = cwRoad.visible = cwOn;
    const sink = prog(t, T0(17) + 0.1, 1.0, ease.in);
    const cwH = t < T0(17) ? prog(t, T0(16) + 0.1, 0.8, ease.out) : 1 - sink;
    causeway.scale.y = Math.max(0.001, cwH); causeway.position.y = 3 * cwH; cwRoad.position.y = 6 * cwH;
    cwCars.forEach((o, n) => { const on = cwOn && cwH > 0.95; o.c.visible = on; const L = LAND - CZ0 - 20; const z = CZ0 + 10 + (((o.z0 + (o.lane ? -1 : 1) * (t - T0(16)) * 30) % L) + L) % L; o.c.position.set(o.lane ? -2.4 : 2.4, 6.1, z); o.c.rotation.y = o.lane ? Math.PI / 2 : -Math.PI / 2; });
    lbl1879.position.set(0, 16, camera.position.z - 72); vis(lbl1879, t, T0(16) + 0.4, T0(17)); if (lbl1879.visible) pop(lbl1879, t, T0(16) + 0.4);
    const silt = t < T0(16) ? 0 : t < T0(17) ? prog(t, T0(16) + 1.6, D(16) - 1.6, ease.out) : t < T0(18) ? 1 - 0.55 * prog(t, T0(17) + 0.5, D(17) - 0.5) : 0.45 * (1 - prog(t, T0(18) + 1.0, D(18) - 1.2, ease.inOut));
    mounds.forEach(o => { const k = clamp(silt * 1.3 - o.d * 0.5); o.m.visible = k > 0.01 && t < T0(19); o.m.scale.set(o.s[0] * k, o.s[1] * k, o.s[2] * k); });
    const bOn = t >= T0(17);
    bridge.visible = bOn; const bk = prog(t, T0(17) + 0.7, 1.2, ease.out);
    bridge.scale.y = Math.max(0.001, bk);
    bus.visible = bOn && bk > 0.98; const bz = LAND - 10 - ((t - T0(17) - 1.9) * 14 % (LAND - BZ0 - 20) + (LAND - BZ0 - 20)) % (LAND - BZ0 - 20);
    bus.position.set(-1.8, DECK + 0.1, bz);
    deckPeople.forEach(o => { o.p.visible = bOn && bk > 0.98; const L = LAND - BZ0 - 10; o.p.position.set(o.x * 0.9, DECK, BZ0 + 5 + (((o.z0 + o.v * t) % L) + L) % L); });
    streaks.forEach((s, n) => { const on = t >= T0(17) && t < T0(18); s.m.visible = on; s.m.position.set(-150 + ((s.x0 + t * 26) % 300), tide.level + 0.06, s.z); });
    gates.forEach((g, k) => { const up = prog(t, T0(18) + 0.4 + k * 0.12, 0.8, ease.out) * (t < T0(19) ? 1 : 0); g.position.y = 3.1 + up * 6.5; });
    jets.forEach(j => { const on = t >= T0(18) + 0.7 && t < T0(19); j.m.visible = on; if (!on) return; const u = ((t - T0(18)) * 0.9 + j.ph) % 1; const x = DX0 + (j.k + 0.5) * gw + j.dx * u * 8; j.m.position.set(x, Math.max(0.45, 3.2 - u * 6), DZ - 6 - u * 150); j.m.scale.set(1, 1, 1 + u); });
    { const k = prog(t, T0(18) + 0.6, 1.6, ease.out); flush.visible = t >= T0(18) + 0.6 && t < T0(19); const L = 4 + k * 200; flush.scale.set(1 + k * 0.6, 1, L); flush.position.set((DX0 + DX1) / 2, 0.1, DZ - 4 - L / 2); }
    sandPush.forEach(s => { const on = t >= T0(18) + 1.0 && t < T0(19); s.m.visible = on; if (!on) return; const u = ((t - T0(18)) * 0.6 + s.ph) % 1; s.m.position.set(DX0 + (s.k + 0.5) * gw + (s.ph - 0.5) * 10, 0.2 + Math.sin(u * 9) * 0.3, DZ - 20 - u * 160); s.m.rotation.y = t * 3 + s.ph * 9; });
    vis(lblGates, t, T0(18) + 0.3, T0(19)); if (lblGates.visible) pop(lblGates, t, T0(18) + 0.3);

    // S19 village + ramparts pop in; titles
    const vk = i => (t < T0(19) ? 0 : prog(t, T0(19) + 0.1 + (i % 37) / 37 * 1.4, 0.5, ease.back));
    villageMeshes.forEach(m => { m.visible = t >= T0(19); if (t >= T0(19) && t < T0(19) + 2.5) instPop(m, vk); });
    vis(title, t, T0(19) + 0.6, T0(19) + 2.7); if (title.visible) pop(title, t, T0(19) + 0.6);
    vis(sub, t, T0(19) + 1.1, T0(19) + 2.7); if (sub.visible) pop(sub, t, T0(19) + 1.1);
    nxt.position.set(4.6, HR + 49.6, 4.6); vis(nxt, t, T0(20) + 0.6, 1e9); if (nxt.visible) pop(nxt, t, T0(20) + 0.6);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera, { push: 0.22, drift: 0.3 });
  const b0a = boatPos(boats[0], T0(11)), b0b = boatPos(boats[0], T1(11));
  dir.add({ t0: 0, from: { pos: [272, 2.8, -214], look: [95, 6, -190] }, to: { pos: [148, 7, -176], look: [40, 16, -125] }, ease: ease.linear, push: 0, drift: 0.35 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 105, radius2: 82, height: 114, height2: 102, a0: 1.05, a1: 0.25, lookY: 106 } })
    .add({ t0: T0(2), from: { pos: [-48, 124, 34], look: [-24, 114, 0] }, to: { pos: [-175, 88, 300], look: [-10, 60, 62] }, ease: ease.inOut, push: 0, drift: 0.15 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 95, radius2: 76, height: 102, height2: 92, a0: 1.3, a1: -0.55, lookY: 82 } })
    .add({ t0: T0(5), from: { pos: [MXC + 30, 140, -70], look: [MXC, 100, -20] }, to: { pos: [MXC + 55, 70, -128], look: [MXC, 66, -40] }, ease: ease.inOut, push: 0 })
    .add({ t0: T0(7), from: { pos: [MXC + 62, 74, -105], look: [MXC, 68, -38] }, to: { pos: [MXC + 16, 70, -80], look: [MXC, 68, -38] }, push: 0.05 })
    .add({ t0: T0(8), from: { pos: [MXC + 92, 72, -38], look: [MXC, 64, -52] }, to: { pos: [MXC + 38, 52, -122], look: [MXC, 62, -45] }, drift: 0.2 })
    .add({ t0: T0(10), orbit: { center: [0, 0, 0], radius: 215, radius2: 155, height: 90, height2: 55, a0: -2.55, a1: -1.35, lookY: 45 } })
    .add({ t0: T0(11), from: { pos: [b0a.x - 30, 8, b0a.z + 8], look: [b0a.x + 4, 4, b0a.z + 4] }, to: { pos: [b0b.x + 22, 6, b0b.z + 24], look: [b0b.x, 5, b0b.z] }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(12), from: { pos: [-132, 10, 26], look: [-146, 4, 0] }, to: { pos: [-56, 60, 30], look: [-64, 55, 0] }, ease: ease.inOut, push: 0, drift: 0.1 })
    .add({ t0: T0(13), from: { pos: [-48, 64, 24], look: [WC.x, WC.y, 0] }, to: { pos: [-53, 60, 15], look: [WC.x, WC.y - 0.5, 0] }, push: 0, drift: 0.2 })
    .add({ t0: T0(14), from: { pos: [192, 4, -192], look: [110, 5, -110] }, to: { pos: [136, 12, -142], look: [100, 10, -100] }, drift: 0.35 })
    .add({ t0: T0(16), from: { pos: [13, 7, 485], look: [0, 6, 420] }, to: { pos: [11, 9, 205], look: [0, 8, 140] }, push: 0.05, drift: 0.35 })
    .add({ t0: T0(17), from: { pos: [-40, 4, 410], look: [0, 4, 350] }, to: { pos: [-16, 5, 215], look: [0, 6, 160] }, push: 0.05 })
    .add({ t0: T0(18), from: { pos: [-20, 22, 440], look: [-90, 4, 535] }, to: { pos: [-55, 15, 470], look: [-90, 5, 548] } })
    .add({ t0: T0(19), from: { pos: [-290, 85, 330], look: [0, 95, 0] }, to: { pos: [20, HR + 52, 26], look: [4.6, HR + 47.5, 4.6] }, ease: ease.inOut, push: 0, drift: 0.3 });
  // punch-zooms on punchlines and numbers
  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), at(/^92/), T0(5), T0(8), at(/^14/), at(/^1879/), at(/^eight/i), T0(13) + 1.5, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 0.5, T0(7) + 0.35, T0(7) + 1.35, T0(7) + 2.35, T0(11) + 0.4, T0(12) + 0.8, T0(13) + 1.5, T0(15) + 1.0, T0(16) + 0.4, T0(18) + 0.3, T0(19) + 0.6, T0(20) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.05, type: 'thud' }, { t: T0(8) + 1.4, type: 'ding' }, { t: T0(9) + 0.5, type: 'thud' }, { t: T0(9) + 1.5, type: 'thud' }, { t: T0(4) + 0.5, type: 'thud' }, { t: T0(18) + 0.5, type: 'ding' });

  // labels draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: is the look target visible from each shot's start/end?
  scene.updateMatrixWorld(true);
  const occ = [rock];
  dir.shots.forEach((s, i) => { if (s.orbit) return; for (const e of [s.from, s.to]) if (!kit.isClear(occ, e.pos, e.look, 2)) console.error(`msm: shot ${i} blocked by rock at`, JSON.stringify(e)); });
  console.error(`msm: ${houses.length} houses, ${ramp2.length} wall segs`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
