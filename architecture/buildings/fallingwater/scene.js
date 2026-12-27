// Fallingwater — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: Bear Run flows toward +z. Upper stream (y = 0) drops over the falls at z = 0 into the pool (y = -6).
// The house sits on the west bank boulders and over the stream; the main terrace cantilevers south over the falls.
import { streakTexture, flowWater, boulder, conifer, glassRoom, stoneMass } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (...a) => new THREE.Vector3(...a);

  // tighter shadows + forest haze for a small, intimate scene
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70 }); sun.shadow.camera.updateProjectionMatrix();
  scene.fog.near = 70; scene.fog.far = 330;

  // ---------------- terrain ----------------
  const FOREST = 0x7aa85c, BED = 0x7d7060;
  const UP = 2, LO = -3.5, WUP = 0, WLO = -6;     // bank tops and water levels above / below the falls
  kit.box(scene, [16, 10, 140], BED, [0, -10.3, -70]);
  kit.box(scene, [16, 10, 140], BED, [0, -16.3, 70]);
  for (const sx of [-1, 1]) {
    kit.box(scene, [150, 12, 140], FOREST, [sx * 83, UP - 12, -70]);
    kit.box(scene, [150, 12, 140], FOREST, [sx * 83, LO - 12, 70]);
  }
  // hill with the quarry (north-west)
  const HILL = 12;
  kit.box(scene, [60, HILL - UP + 1, 40], FOREST, [-58, UP - 1, -52]);
  kit.box(scene, [20, 5, 30], FOREST, [-36, UP - 1, -47]);
  // sandstone strata on the cliff faces either side of the falls + the brink ledge
  const SAND = [0xa88f6a, 0xb9a27c, 0x9c8462, 0xc2ab84];
  const rS = rng(21);
  for (const sx of [-1, 1]) for (let y = LO - 0.2, n = 0; y < UP - 0.2; n++) {
    const h = 0.6 + rS() * 0.5;
    const w = 12 + rS() * 6; kit.box(scene, [w, h, 0.9 + rS() * 0.5], SAND[n % 4], [sx * (8.6 + w / 2 + rS() * 0.6), y, -0.1 + rS() * 0.3]);
    y += h;
  }
  kit.box(scene, [16.4, 0.7, 2.0], 0x9c8462, [0, -1.0, -1.1]);             // the brink ledge just under the water
  for (let y = WLO - 0.3, n = 0; y < -1.2; n++) { const h = 0.7 + rS() * 0.4; kit.box(scene, [16.2, h, 0.6], SAND[n % 4], [0, y, -0.1]); y += h; }

  // ---------------- animated water ----------------
  const texFlat = streakTexture(3, { base: '#5aa2c2', n: 170, len: [14, 50], w: [2, 5] });
  const texFall = streakTexture(9, { base: '#9fd0e6', streak: 'rgba(255,255,255,', n: 230, len: [30, 120], w: [2, 7] });
  const waters = [
    flowWater(scene, [16, 140], [0, WUP, -70], { tex: texFlat, repeat: [2, 16], speed: 0.55 }),
    flowWater(scene, [16, 140], [0, WLO, 70], { tex: texFlat, repeat: [2, 16], speed: 0.35 }),
    flowWater(scene, [16, 6.4], [0, -3.0, 0.55], { tex: texFall, repeat: [3, 1.2], speed: 1.7, kind: 'fall' }),
    flowWater(scene, [15, 6.2], [0, -3.1, 0.85], { tex: texFall, repeat: [2, 0.9], speed: 2.4, kind: 'fall', opacity: 0.55 }),
  ];
  waters[2].rotation.x = -0.12; waters[3].rotation.x = -0.18;
  on(t => waters.forEach(w => w.userData.tick(t)));
  // foam at the foot of the falls + ripples riding the current
  const foamMat = kit.mat(0xf4fbff, { roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0.15 });
  const foamGeo = new THREE.IcosahedronGeometry(1, 0), foam = [], rF = rng(4);
  for (let i = 0; i < 46; i++) {
    const m = new THREE.Mesh(foamGeo, foamMat); m.position.set(-7.4 + rF() * 14.8, WLO + 0.05, 0.9 + rF() * 3.2);
    m.userData = { s: 0.35 + rF() * 0.55, ph: rF() * 6.3, x0: m.position.x, z0: m.position.z }; scene.add(m); foam.push(m);
  }
  const ripGeo = new THREE.BoxGeometry(0.14, 0.03, 1.4), ripples = [];
  for (let i = 0; i < 90; i++) {
    const m = new THREE.Mesh(ripGeo, foamMat); const upper = i < 45;
    m.userData = { upper, x: -7 + rF() * 14, z0: rF(), v: (upper ? 2.6 : 1.6) + rF() * 1.2 }; scene.add(m); ripples.push(m);
  }
  on(t => {
    foam.forEach(m => { const u = m.userData, k = 0.6 + 0.4 * Math.sin(t * 5 + u.ph); m.scale.set(u.s * k * 1.3, u.s * k * 0.7, u.s * k); m.position.y = WLO + 0.1 + Math.abs(Math.sin(t * 3 + u.ph)) * 0.3; m.position.z = u.z0 + ((t * 0.8 + u.ph) % 2.2); m.rotation.y = t + u.ph; });
    ripples.forEach(m => { const u = m.userData, L = u.upper ? 60 : 50; const z = ((u.z0 * L + t * u.v) % L); m.position.set(u.x, u.upper ? WUP + 0.03 : WLO + 0.03, u.upper ? -L + z : 3 + z); });
  });

  // ---------------- rocks ----------------
  const rB = rng(8);
  for (let i = 0; i < 26; i++) { const z = -45 + rB() * 42; boulder(scene, [-6 + rB() * 12, WUP - 0.3, z], [0.6 + rB() * 1.1, 0.5 + rB() * 0.5, 0.6 + rB() * 1.0], SAND[i % 4], rB() * 3); }
  for (let i = 0; i < 18; i++) { const z = 5 + rB() * 35; boulder(scene, [-7 + rB() * 14, WLO - 0.3, z], [0.6 + rB() * 1.3, 0.5 + rB() * 0.7, 0.7 + rB() * 1.1], SAND[i % 4], rB() * 3); }
  // the big boulders the house sits on
  [[-9, -6, 2.4], [-4, -7, 2.0], [-1, -12, 2.2], [-8, -12, 2.6], [1.5, -3.8, 1.6], [-11, -3, 1.9]].forEach(([x, z, s], i) =>
    boulder(scene, [x, -0.2, z], [s * 1.2, s * 0.75, s], SAND[i % 4], i * 1.7));
  const clientRock = boulder(scene, [6, WLO + 0.2, 9], [1.6, 1.0, 1.4], 0xa48c68, 0.4);

  // ---------------- forest ----------------
  const groundY = (x, z) => (x < -28 && x > -88 && z < -32 && z > -72 ? HILL : (z < 0 ? UP : LO));
  const rT = rng(37);
  const plantForest = camSegs => { const nearCam = (x, z) => camSegs.some(([a, b]) => { const dx = b[0] - a[0], dz = b[2] - a[2], L = dx * dx + dz * dz || 1; const k = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / L); return Math.hypot(x - a[0] - k * dx, z - a[2] - k * dz) < 11; });
  for (let i = 0; i < 420; i++) {
    const x = -110 + rT() * 220, z = -100 + rT() * 190;
    if (Math.abs(x) < 9.5) continue;                                        // stream
    if (x > -26 && x < 28 && z > -26 && z < 32) continue;                    // clearing around the house / camera paths
    if (Math.abs(z + 42) < 5 && Math.abs(x) < 60) continue;                  // road
    if (x > -38 && x < -16 && z > -36 && z < -14) continue;                  // quarry
    if (nearCam(x, z)) continue;
    const y = groundY(x, z);
    if (rT() < 0.55) kit.tree(scene, [x, y, z], 2.4 + rT() * 1.8); else conifer(scene, [x, y, z], 2.2 + rT() * 1.4, [0x3f7a4a, 0x4a8650, 0x356b42][i % 3]);
  }
  // a few small trees and rhododendrons in the clearing for close-up texture
  [[-22, -18, 1.3], [-24, -4, 1.6], [16, -20, 1.4], [22, -14, 1.2], [-20, 14, 1.5], [24, 4, 1.5], [12, 28, 1.3], [-14, 26, 1.4]].forEach(([x, z, s], i) =>
    !nearCam(x, z) && (i % 2 ? conifer : kit.tree)(scene, [x, groundY(x, z), z], s));
  };
  const bushMat = kit.mat(0x5f9a4e, { roughness: 0.9 }), bushGeo = new THREE.IcosahedronGeometry(1, 0);
  for (let i = 0; i < 70; i++) {
    const x = (rT() < 0.5 ? -1 : 1) * (9.5 + rT() * 16), z = -30 + rT() * 60;
    if (x < -9 && x > -18 && z > -16 && z < 0) continue;
    const m = new THREE.Mesh(bushGeo, bushMat); m.scale.set(0.9 + rT(), 0.6 + rT() * 0.5, 0.9 + rT()); m.position.set(x, groundY(x, z) + 0.3, z); m.castShadow = true; scene.add(m);
  }

  // falling leaves drifting through the clearing (animated props everywhere)
  const leafGeo = new THREE.PlaneGeometry(0.3, 0.2), leaves = [];
  const leafMats = [0xe8a33a, 0xd9682e, 0xc8b440, 0x8fbf5a].map(c => new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.8 }));
  for (let i = 0; i < 320; i++) { const m = new THREE.Mesh(leafGeo, leafMats[i % 4]); m.userData = { x: -26 + rF() * 56, z: -26 + rF() * 70, y0: rF() * 18, v: 0.5 + rF() * 0.6, ph: rF() * 6.3 }; scene.add(m); leaves.push(m); }
  on(t => leaves.forEach(m => { const u = m.userData, y = 16 - ((u.y0 + t * u.v) % 20); m.position.set(u.x + Math.sin(t * 0.9 + u.ph) * 1.2, y, u.z + Math.cos(t * 0.7 + u.ph) * 0.8); m.rotation.set(t * 2 + u.ph, t * 1.3, u.ph); }));

  // ---------------- road, bridge, car ----------------
  const RZ = -42;
  kit.box(scene, [120, 0.05, 4.5], 0xb8a888, [-66, UP, RZ]); kit.box(scene, [120, 0.05, 4.5], 0xb8a888, [66, UP, RZ]);
  kit.box(scene, [20, 0.5, 4.8], 0xd9c9a2, [0, UP - 0.2, RZ]);
  for (const s of [-1, 1]) kit.box(scene, [20, 0.6, 0.25], 0xd9c9a2, [0, UP + 0.3, RZ + s * 2.3]);
  const car = kit.car(scene, [0, UP, RZ + 1], 0x3a3f47, 0); car.scale.setScalar(0.85);
  on(t => { const x = -70 + ((t * 7) % 140); car.position.set(x, UP + 0.05 + (Math.abs(x) < 10 ? 0.3 : 0), RZ + 1); });

  // ---------------- quarry ----------------
  const Q = V3(-26, UP, -25);
  [[0, 0, 0, 8, 1.6, 7], [-2, 1.6, -1.5, 7, 1.6, 6], [-4, 3.2, -3, 6, 1.6, 6], [-6, 4.8, -4, 6, 2, 6], [-8, 6.8, -5, 5, 2, 5]].forEach(([dx, y, dz, w, h, d], i) =>
    kit.box(scene, [w, h, d], SAND[(i + 1) % 4], [Q.x + dx, Q.y + y, Q.z + dz]));
  const quarryPile = []; for (let i = 0; i < 8; i++) quarryPile.push(kit.box(scene, [1.2, 0.35, 0.8], SAND[i % 4], [Q.x + 2 + (i % 3) * 1.3, Q.y + 1.6 + Math.floor(i / 3) * 0.36, Q.z + 1.5]));
  const workers = [kit.person(scene, [Q.x + 3.5, Q.y + 1.6, Q.z - 1]), kit.person(scene, [Q.x + 1, Q.y + 1.6, Q.z + 2]), kit.person(scene, [Q.x - 1.5, Q.y + 3.2, Q.z - 1])];

  // ---------------- the cabin (naive version) ----------------
  const CAB = V3(18, LO, 14);
  const cabin = new THREE.Group(); cabin.position.copy(CAB); cabin.rotation.y = Math.atan2(CAB.x - 0, CAB.z - 0.6); scene.add(cabin);
  const LOG = 0x8a5a3a, LOG2 = 0x7a4c30;
  kit.box(cabin, [6, 0.2, 5], LOG2, [0, 0, 0]);
  kit.box(cabin, [1.8, 3, 0.2], LOG, [-2.1, 0, -2.5]); kit.box(cabin, [1.8, 3, 0.2], LOG, [2.1, 0, -2.5]);
  kit.box(cabin, [2.4, 1.0, 0.2], LOG, [0, 0, -2.5]); kit.box(cabin, [2.4, 0.6, 0.2], LOG, [0, 2.4, -2.5]);
  kit.box(cabin, [6, 3, 0.2], LOG, [0, 0, 2.5]);
  for (const s of [-1, 1]) kit.box(cabin, [0.2, 3, 5], LOG, [s * 3, 0, 0]);
  for (const s of [-1, 1]) { const r = kit.box(cabin, [6.8, 0.2, 3.4], 0x5a3a2a, [0, 3.55, s * 1.35]); r.rotation.x = s * 0.55; }
  for (const s of [-1, 1]) { const g = kit.box(cabin, [0.2, 1.4, 4.6], LOG, [s * 3, 3.0, 0]); g.scale.y = 1; }
  // picture-frame trim round the window (inside + outside)
  for (const zz of [-2.65, -2.35]) {
    kit.box(cabin, [2.7, 0.15, 0.1], 0xe9dcc0, [0, 0.95, zz]); kit.box(cabin, [2.7, 0.15, 0.1], 0xe9dcc0, [0, 2.38, zz]);
    for (const s of [-1, 1]) kit.box(cabin, [0.15, 1.55, 0.1], 0xe9dcc0, [s * 1.27, 0.95, zz]);
  }
  kit.box(cabin, [1.6, 0.8, 0.9], 0x6b4e36, [-1.6, 0.2, 1.2]);                // table
  const family = [kit.person(cabin, [-1.25, 0.2, -1.1], 0.95), kit.person(cabin, [1.3, 0.2, -1.0], 0.85)];
  const meh = kit.bubble(cabin, 'Pretty… I guess', [1.1, 2.05, -1.2], 0.32); meh.visible = false;
  const cabL = (x, y, z) => { cabin.updateMatrixWorld(true); return cabin.localToWorld(V3(x, y, z)).toArray(); };

  // client on his rock, below the falls
  const client = kit.person(scene, [6, WLO + 1.15, 9]);
  const askB = kit.bubble(scene, 'Nice view, please!', [6.3, WLO + 3.2, 9], 0.8); askB.visible = false;

  // ---------------- the house ----------------
  const OCHRE = 0xead6a6;
  const ochre = kit.mat(OCHRE, { unique: true, roughness: 0.8 });
  const terrMat = kit.mat(OCHRE, { unique: true, roughness: 0.8, transparent: true });
  const glassMat = kit.mat(0x5d7f90, { unique: true, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.45 });
  const frameMat = kit.mat(0xa8322a, { unique: true, roughness: 0.5 });
  const house = new THREE.Group(); scene.add(house);
  const upper = new THREE.Group(); house.add(upper);
  const piers = new THREE.Group(); scene.add(piers);
  [[-10, -6], [-6, -6], [-2, -6], [-10, -12], [-6, -12], [-1, -12]].forEach(([x, z], i) => kit.box(piers, [1.3, 3.5, 1.3], SAND[i % 4], [x, -0.4, z]));
  // living level (floor top 3.7)
  const FL = 3.1, FT = 3.7;
  kit.box(house, [16, 0.6, 11], 0, [-5, FL, -8.5], { material: ochre });
  glassRoom(kit, house, [-13, 3], [-14, -3], FT, 2.7, { glassMat, frameMat, sides: 'se' });
  stoneMass(kit, house, [-4.5, -13.75], [17, 0.5], FT, 6.4, 5);
  const tower = stoneMass(kit, house, [-14.5, -11], [3, 3.2], -0.3, 14.6, 11);
  // fireplace + the boulder hearth
  kit.box(house, [0.4, 1.6, 1.8], 0x2a211b, [-12.85, FT, -11]);
  const hearth = boulder(house, [-11.6, FT - 0.5, -11], [1.5, 1.05, 1.4], 0x9e8a6c, 0.9);
  const fireMat = kit.mat(0xff8a2b, { unique: true, emissive: 0xff6a00, emissiveIntensity: 1.4 });
  const flames = [0, 1, 2].map(i => { const f = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.8, 6), fireMat); f.position.set(-12.55, FT + 0.45, -11.4 + i * 0.4); house.add(f); return f; });
  kit.box(house, [3.2, 0.05, 2.2], 0xb4473a, [-7.5, FT, -9]);                  // rug
  kit.box(house, [2.6, 0.5, 0.9], 0x6b4e36, [-7.5, FT, -11.4]);              // sofa
  const sitters = [kit.person(house, [-8.3, FT, -11.2], 0.9), kit.person(house, [-6.6, FT, -11.1], 0.9)];
  // main terrace: cantilever south over the falls (pivot at its root, z = -3)
  const terrS = new THREE.Group(); terrS.position.set(-4, FL, -3); house.add(terrS);
  kit.box(terrS, [14, 0.6, 5], 0, [0, 0, 2.5], { material: terrMat });
  kit.box(terrS, [14, 1.1, 0.35], 0, [0, 0.6, 4.83], { material: terrMat });
  for (const s of [-1, 1]) kit.box(terrS, [0.35, 1.1, 5], 0, [s * 6.83, 0.6, 2.5], { material: terrMat });
  const beamX = [-5, -1.7, 1.7, 5];
  beamX.forEach(x => kit.box(terrS, [0.45, 0.7, 5.6], 0, [x, -0.7, 2.2], { material: terrMat }));
  const terrPeople = [kit.person(terrS, [-3, 0.6, 2.4], 0.95), kit.person(terrS, [2.5, 0.6, 3.2], 0.9)];
  // rebar (two sets: what Wright drew, and the extra the builders slipped in)
  const rebarMat = kit.mat(0x3b3f45, { unique: true, emissive: 0x222222 });
  const rebarA = [], rebarB = [];
  for (let i = 0; i < 9; i++) { const x = -6.3 + i * 1.5; rebarA.push(kit.rod(terrS, [x, 0.3, -2], [x, 0.3, 4.7], 0.07, 0, { material: rebarMat })); rebarB.push(kit.rod(terrS, [x + 0.77, 0.3, -2], [x + 0.77, 0.3, 4.7], 0.07, 0, { material: rebarMat })); }
  [...rebarA, ...rebarB].forEach(r => (r.visible = false));
  // post-tensioning cables + jacks (2002)
  const cableMat = kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.4 });
  const cables = beamX.slice(0, 3).flatMap(x => [-1, 1].map(s => kit.rod(terrS, [x + s * 0.3, -0.45, -1.5], [x + s * 0.3, -0.45, 5.05], 0.06, 0, { material: cableMat })));
  cables.forEach(c => (c.visible = false));
  const jacks = beamX.slice(0, 3).map(x => { const j = kit.box(terrS, [0.8, 0.6, 0.5], 0xf2b632, [x, -0.85, 5.25]); j.visible = false; return j; });
  // east terrace over the stream
  const eastT = new THREE.Group(); eastT.position.set(3, FL, -11.5); house.add(eastT);
  kit.box(eastT, [6, 0.6, 5], 0, [3, 0, 0], { material: ochre });
  kit.box(eastT, [0.35, 1.0, 5], 0, [5.83, 0.6, 0], { material: ochre });
  for (const s of [-1, 1]) kit.box(eastT, [6, 1.0, 0.35], 0, [3, 0.6, s * 2.33], { material: ochre });
  // living roof + second floor + its terrace (upper group: hidden for interior x-rays)
  kit.box(upper, [16, 0.5, 11], 0, [-5, 6.4, -8.5], { material: ochre });
  glassRoom(kit, upper, [-11, -3], [-13, -5], 6.9, 2.5, { glassMat, frameMat, sides: 'se' });
  stoneMass(kit, upper, [-7, -13.4], [8.5, 0.5], 6.9, 9.4, 7);
  kit.box(upper, [10.5, 0.5, 9], 0, [-7.5, 9.4, -9], { material: ochre });
  const T2 = new THREE.Group(); T2.position.set(1.75, 6.9, -6.3); upper.add(T2);
  kit.box(T2, [9.5, 0.45, 4.6], 0, [0, 0, 0], { material: ochre });
  kit.box(T2, [9.5, 1.0, 0.35], 0, [0, 0.45, 2.13], { material: ochre });
  kit.box(T2, [0.35, 1.0, 4.6], 0, [4.58, 0.45, 0], { material: ochre });
  // third floor study with the mullion-free corner (corner at x = -8, z = -9)
  const Y3 = 9.9, H3 = 2.3;
  glassRoom(kit, upper, [-13, -8], [-14, -10.25], Y3, H3, { glassMat, frameMat, sides: 'e' });
  glassRoom(kit, upper, [-13, -9.25], [-14, -9], Y3, H3, { glassMat, frameMat, sides: 's' });
  kit.box(upper, [5.6, 0.4, 5.6], 0, [-10.6, Y3 + H3, -11.6], { material: ochre });
  const reader = kit.person(upper, [-10.5, Y3, -11.5], 0.85);
  const casements = [];
  const mkCase = (pos, rotY, axis) => {        // hinge pivot + glass leaf (1.2 wide) + red frame on the hinge side only
    const piv = new THREE.Group(); piv.position.set(...pos); piv.rotation.y = rotY; upper.add(piv);
    const leaf = new THREE.Group(); piv.add(leaf);
    kit.box(leaf, [1.2, 1.9, 0.05], 0, [0.6, 0.15, 0], { material: glassMat });
    kit.box(leaf, [0.1, 1.9, 0.1], 0, [0.05, 0.15, 0], { material: frameMat });
    kit.box(leaf, [1.2, 0.08, 0.1], 0, [0.6, 0.15, 0], { material: frameMat }); kit.box(leaf, [1.2, 0.08, 0.1], 0, [0.6, 1.97, 0], { material: frameMat });
    casements.push({ piv, base: rotY, dir: axis }); return piv;
  };
  mkCase([-9.25, Y3, -9], 0, 1);                       // south face, hinge at x=-9.25, opens outward (+z)
  mkCase([-8, Y3, -10.25], -Math.PI / 2, -1);           // east face, hinge at z=-10.25, opens outward (+x)
  const lblCorner = kit.label(scene, 'NO CORNER POST', [-7.4, Y3 + 1.9, -8.4], 0.36, { depthTest: false }); lblCorner.visible = false;

  // hatch + hanging stair down to the stream
  const hatchHole = kit.box(house, [1.3, 0.62, 1.3], 0x1d2a30, [2.2, FL + 0.005, -6.3]);
  const hatchA = kit.box(house, [1.4, 0.06, 0.7], 0, [2.2, FT + 0.01, -6.65], { material: glassMat });
  const hatchB = kit.box(house, [1.4, 0.06, 0.7], 0, [2.2, FT + 0.01, -5.95], { material: glassMat });
  const steps = [];
  for (let i = 0; i < 9; i++) steps.push(kit.box(house, [0.5, 0.1, 1.2], 0, [3.25 + i * 0.42, FL - 0.35 - i * 0.36, -6.3], { material: ochre }));
  const hangers = [[4.2, -6.95], [4.2, -5.65], [6.3, -6.95], [6.3, -5.65]].map(([x, z]) => kit.rod(house, [x, 6.9, z], [x, x < 5 ? 1.95 : 0.35, z], 0.04, 0x8e959c));
  const stairRock = boulder(scene, [7.3, -0.35, -6.3], [1.2, 0.6, 1.2], 0xa48c68, 1.1);
  const walker = kit.person(scene, [0, 0, 0], 0.9);
  const lblHatch = kit.label(scene, 'HATCH TO THE STREAM', [5.6, 4.4, -5.0], 0.4); lblHatch.visible = false;

  // engineers (S9) on the east bank, by the brink
  const engineers = new THREE.Group(); scene.add(engineers);
  kit.box(engineers, [1.6, 0.9, 1.0], 0x6b4e36, [11.5, UP, -4]);
  kit.box(engineers, [1.4, 0.03, 0.9], 0xdfe8f2, [11.5, UP + 0.9, -4]);
  const engs = [kit.person(engineers, [10.6, UP, -2.9]), kit.person(engineers, [12.3, UP, -2.7]), kit.person(engineers, [12.6, UP, -5.0])];
  const bubA = kit.bubble(scene, 'Too long!', [10.4, UP + 2.3, -2.9], 0.55), bubB = kit.bubble(scene, 'More steel!', [12.4, UP + 2.6, -2.7], 0.55);
  [bubA, bubB].forEach(b => (b.visible = false));

  // labels
  const dimRod = kit.rod(scene, [3.5, FL - 0.2, -3], [3.5, FL - 0.2, 2], 0.05, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 });
  const lbl15 = kit.label(scene, '15 ft', [3.6, FL - 1.0, -0.5], 1.0); lbl15.visible = false; dimRod.visible = false;
  const lbl2x = kit.label(scene, '2× STEEL', [3.4, FT + 1.9, 0.6], 0.85); lbl2x.visible = false;
  const refLine = kit.rod(scene, [3.15, FT, -3], [3.15, FT, 2.4], 0.05, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }); refLine.visible = false;
  const lbl7 = kit.label(scene, '7 in', [3.3, FT + 0.9, 3.1], 0.9, { color: '#ffd166' }); lbl7.visible = false;
  const lbl2002 = kit.label(scene, '2002', [1.2, FT + 0.6, 2.6], 0.75, { depthTest: false }); lbl2002.visible = false;
  const lblBoulder = kit.label(scene, 'BOULDER = HEARTH', [-10.6, FT + 2.3, -10.6], 0.5); lblBoulder.visible = false;
  const lblStone = kit.label(scene, 'LOCAL SANDSTONE', [Q.x + 2, Q.y + 7.5, Q.z + 2], 1.6); lblStone.visible = false;
  const lblOver = kit.label(scene, 'ON the falls!', [3, 2.2, 1], 1.3, { depthTest: false }); lblOver.visible = false;
  const title = kit.label(scene, 'FALLINGWATER', [-3, 19.5, -7], 4.2); title.visible = false;
  const sub = kit.label(scene, 'Mill Run, Pennsylvania · 1937', [-3, 16.3, -7], 1.8); sub.visible = false;

  // flying stones for the sandstone beat (quarry -> tower)
  const flyers = [];
  for (let i = 0; i < 22; i++) { const b = kit.box(scene, [1.5, 0.5, 1.0], SAND[i % 4], [0, 0, 0], { center: true }); b.visible = false; flyers.push(b); }
  const TL = tower.layers, TL0 = TL.findIndex(m => m.position.y > 6);

  // Gus + splashes
  const gus = kit.pigeon(scene, 0.55); gus.visible = false;
  const splash = []; for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(foamGeo, foamMat); m.visible = false; scene.add(m); splash.push(m); }
  const wheee = kit.bubble(scene, 'Wheee!', [0, 0, 0], 0.7); wheee.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 0.55); next.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const W = words || [];
  const wordAt = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const tFifteen = wordAt(/^(15|fifteen)/i, T0(7)) ?? T0(7) + 4;
  const tTwice = wordAt(/^twice/i, T0(9)) ?? T0(9) + 3;
  const tSeven = wordAt(/^(7|seven)/i, T0(10)) ?? T0(10) + 3;
  const t2002 = wordAt(/^(2002|two)/i, T0(12)) ?? T0(12) + 0.3;
  const tOpen = wordAt(/^swing/i, T0(14)) ?? T0(14) + 3;
  const tFall = T0(16) + D(16) * 0.62;
  const splashAt = (p, t, t0) => splash.forEach((m, i) => {
    const k = (t - t0) / 0.7; m.visible = k > 0 && k < 1; if (!m.visible) return;
    const a = i / splash.length * Math.PI * 2; m.position.set(p.x + Math.cos(a) * k * 0.9, p.y + Math.sin(k * Math.PI) * 0.9 * (0.6 + (i % 3) * 0.3), p.z + Math.sin(a) * k * 0.9); m.scale.setScalar(0.16 * (1 - k * 0.6));
  });

  // final terrace sag (rad): sags in S10, held by the cables in S12
  const SAG = 0.13, HOLD = 0.1;
  terrS.updateMatrixWorld(true);

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(18) - 0.3, 1.6));
    sun.target.position.set(0, 0, -5);

    // S0 client + ask
    client.visible = t < T0(4); showPop(askB, t, 1.4, T0(1));
    client.rotation.y = Math.sin(t * 2) * 0.3;
    // S1-S4 cabin
    const cabK = t < T0(1) ? 0 : prog(t, T0(1) + 0.15, 0.6, ease.back) * (1 - prog(t, T0(4) + 0.1, 0.6, ease.in));
    cabin.visible = cabK > 0.002; cabin.scale.setScalar(Math.max(0.002, cabK));
    family.forEach((p, i) => (p.position.y = 0.2 + Math.abs(Math.sin(t * 4 + i)) * 0.05));
    showPop(meh, t, T0(3) + 0.9, T0(4));

    // S5-S7 the house: hovers over the falls, then drops onto stone piers
    const hov = t < T0(7) ? 9 + Math.sin(t * 1.6) * 0.5 : lerp(9 + Math.sin(T0(7) * 1.6) * 0.5, 0, prog(t, T0(7) + 0.2, 0.9, ease.in));
    house.visible = t >= T0(5) - 0.05; house.position.y = hov;
    if (t >= T0(5) && t < T0(6)) house.scale.setScalar(Math.max(0.01, prog(t, T0(5) + 0.2, 0.6, ease.back))); else house.scale.setScalar(1);
    piers.visible = t >= T0(7); piers.scale.y = Math.max(0.01, prog(t, T0(7) + 0.1, 0.8, ease.out));
    const ext = prog(t, T0(7) + 1.4, 1.2, ease.out);
    terrS.visible = eastT.visible = t >= T0(7) + 1.4;
    terrS.scale.z = Math.max(0.01, ext); eastT.scale.x = Math.max(0.01, ext);
    showPop(lblOver, t, T0(5) + 0.8, T0(6));
    kit.growRod(dimRod, prog(t, tFifteen - 0.2, 0.5)); dimRod.visible = dimRod.visible && t < T0(8);
    showPop(lbl15, t, tFifteen, T0(8));

    // S8 interior x-ray: upper floors lift away
    upper.visible = !(t >= T0(8) && t < T0(9)) && !(t >= T0(15) && t < T0(16));
    flames.forEach((f, i) => { f.scale.set(1, 0.7 + 0.5 * Math.abs(Math.sin(t * 9 + i * 2.1)), 1); f.rotation.y = t * 3 + i; });
    fireMat.emissiveIntensity = 1.2 + 0.6 * Math.sin(t * 13);
    showPop(lblBoulder, t, T0(8) + 1.2, T0(9));
    sitters.forEach((p, i) => (p.rotation.z = Math.sin(t * 2 + i) * 0.05));

    // S9 engineers + rebar x-ray
    engineers.visible = t >= T0(9) - 0.01 && t < T0(10);
    engs.forEach((p, i) => { p.position.y = UP + Math.abs(Math.sin(t * 6 + i)) * 0.18; p.rotation.y = Math.sin(t * 3 + i) * 0.5; });
    showPop(bubA, t, T0(9) + 0.4, T0(10)); showPop(bubB, t, T0(9) + 1.3, T0(10));
    const xr = t >= T0(9) && t < T0(10) ? prog(t, T0(9) + 1.8, 0.5) : 0;
    terrMat.opacity = 1 - 0.65 * xr; terrMat.depthWrite = xr < 0.5;
    const ga = prog(t, T0(9) + 1.9, 0.6), gb = prog(t, tTwice - 0.1, 0.5, ease.out);
    rebarA.forEach(r => { kit.growRod(r, ga); r.visible = r.visible && xr > 0; }); rebarB.forEach(r => { kit.growRod(r, gb); r.visible = r.visible && xr > 0 && t >= tTwice - 0.1; });
    rebarMat.emissive.setHex(t >= tTwice ? 0x7a1a10 : 0x222222);
    showPop(lbl2x, t, tTwice, T0(10));

    // S10 sag, S12 cables hold it
    const sag = SAG * prog(t, T0(10) + 0.4, 2.6, ease.inOut);
    const hold = prog(t, T0(12) + D(12) * 0.55, 1.2);
    terrS.rotation.x = t < T0(12) ? sag : lerp(SAG, HOLD, hold);
    terrPeople.forEach((p, i) => { p.rotation.x = -terrS.rotation.x; p.position.x = (i ? 2.5 : -3) + Math.sin(t * 0.8 + i * 2) * 1.2; });
    vis(refLine, t, T0(10) + 0.3, T0(11));
    showPop(lbl7, t, tSeven, T0(11));
    const cabOn = t >= T0(12) + 0.3 && t < T0(13);
    cables.forEach((c, i) => { kit.growRod(c, prog(t, T0(12) + 0.3 + i * 0.12, 1.4, ease.out)); c.visible = c.visible && cabOn; });
    cableMat.emissiveIntensity = 0.4 + 1.4 * Math.max(0, Math.sin(clamp((t - (T0(12) + D(12) * 0.55)) / 1.0) * Math.PI));
    jacks.forEach((j, i) => { j.visible = cabOn; j.scale.y = 1 + 0.3 * Math.max(0, Math.sin((t - T0(12)) * 8 + i)) * (1 - hold); });
    showPop(lbl2002, t, t2002, T0(13));

    // S14 corner casements swing open
    const op = prog(t, tOpen, 1.0, ease.out) * (t < T0(15) ? 1 : 0);
    casements.forEach(c => (c.piv.rotation.y = c.base + c.dir * -1.25 * op));
    showPop(lblCorner, t, tOpen + 0.6, T0(15));
    reader.rotation.y = Math.sin(t * 0.7) * 0.6;

    // S15 hatch + stair + walker
    const hk = t >= T0(15) ? prog(t, T0(15) + 0.2, 0.7) : 0;
    hatchA.position.z = -6.65 - 0.75 * hk; hatchB.position.z = -5.95 + 0.75 * hk; hatchHole.visible = hk > 0.05;
    steps.forEach((s, i) => { const ts = T0(15) + 0.7 + i * 0.12; s.visible = t >= ts; const y0 = s.userData.y0 ?? (s.userData.y0 = s.position.y); s.position.y = y0 + 1.5 * (1 - prog(t, ts, 0.3, ease.out)); });
    hangers.forEach(h => (h.visible = t >= T0(15) + 1.2));
    showPop(lblHatch, t, T0(15) + 1.0, T0(16));
    const wk = prog(t, T0(15) + 2.0, D(15) - 1.9, ease.linear);
    walker.visible = t >= T0(15) + 1.9 && t < T0(16);
    const si = Math.min(8, wk * 9);
    walker.position.set(2.2 + wk * 4.4, lerp(FT, 0.2, clamp(wk * 1.05)) + Math.abs(Math.sin(wk * 30)) * 0.08, -6.3); walker.rotation.y = 0;

    // S16 Gus: hops down, splashes, drifts to the brink, goes over
    let gOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gOn = true; const a = prog(t, T0(16), D(16) * 0.3, ease.linear), b = prog(t, T0(16) + D(16) * 0.3, tFall - T0(16) - D(16) * 0.3, ease.inOut), c = prog(t, tFall, 0.6, ease.in);
      let p;
      if (b <= 0) { p = V3(lerp(3.4, 6.9, a), lerp(FL - 0.3, 0.35, a) + Math.abs(Math.sin(a * Math.PI * 7)) * 0.4, -6.3); gus.rotation.set(0, 0, 0); }
      else if (c <= 0) { p = V3(lerp(6.9, 6.2, b), WUP + 0.02 + Math.sin(t * 9) * 0.06, lerp(-6.3, 0.2, b)); gus.rotation.set(0, -Math.PI / 2 + Math.sin(t * 5) * 0.5, Math.sin(t * 7) * 0.15); }
      else { p = V3(6.2, lerp(WUP, WLO + 0.3, c), 0.2 + 2.2 * c); gus.rotation.set(c * 4, -Math.PI / 2, c * 2); }
      if (t > tFall + 0.6) { const k = prog(t, tFall + 0.6, 1.0, ease.out); p = V3(6.2, WLO + 0.3 + 2.2 * k, 2.4 + 1.2 * k); gus.rotation.set(0, -Math.PI / 2 + 0.4, 0); }
      gus.scale.setScalar(0.8); gus.position.copy(p); gus.userData.flap(t, c > 0 || a < 0.05);
      wheee.position.set(p.x - 0.2, p.y + 0.9, p.z); showPop(wheee, t, tFall - 0.1, T0(17));
    }
    if (t >= T0(16) && t < T0(17)) {
      if (t < tFall) splashAt(V3(6.9, WUP, -6.0), t, T0(16) + D(16) * 0.3); else splashAt(V3(6.2, WLO, 2.4), t, tFall + 0.55);
    } else splash.forEach(m => (m.visible = false));

    // S17 sandstone: stones arc from the quarry into the tower's rough courses
    const sOn = t >= T0(17) && t < T0(18);
    const nFly = flyers.length, nRebuild = TL.length - TL0;
    flyers.forEach((b, i) => {
      const ts = T0(17) + 0.3 + i * (D(17) - 1.6) / nFly, k = prog(t, ts, 0.9, ease.inOut);
      b.visible = sOn && k > 0 && k < 1;
      const tgt = TL[Math.min(TL.length - 1, TL0 + Math.floor((i + 1) * nRebuild / nFly) - 1)].position;
      b.position.set(lerp(Q.x + 3, tgt.x, k), lerp(Q.y + 2, tgt.y + 0.2, k) + Math.sin(k * Math.PI) * 7, lerp(Q.z + 1.5, tgt.z, k)); b.rotation.set(k * 6, k * 3, 0);
    });
    const built = sOn ? clamp((t - (T0(17) + 1.2)) / (D(17) - 1.6)) : 1;
    TL.forEach((m, i) => (m.visible = i < TL0 || i - TL0 < built * nRebuild + 0.01 || !sOn));
    workers.forEach((p, i) => { p.rotation.z = Math.sin(t * 6 + i * 2) * 0.25; });
    showPop(lblStone, t, T0(17) + 0.5, T0(18));

    // S18-S19 titles, Gus on the parapet
    showPop(title, t, T0(18) + 0.6, 1e9); showPop(sub, t, T0(18) + 1.1, 1e9);
    if (t >= T0(19) - 0.1) {
      gOn = true; gus.scale.setScalar(0.55); terrS.updateMatrixWorld(true);
      const perch = terrS.localToWorld(V3(3.2, 1.72, 4.83)); const k = prog(t, T0(19) - 0.1, 0.9, ease.out);
      gus.position.set(perch.x + lerp(4, 0, k), perch.y + lerp(3, 0, k), perch.z + lerp(3, 0, k)); gus.rotation.set(0, -0.9 + Math.sin(t * 3) * 0.25 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
      next.position.set(perch.x + 0.1, perch.y + 1.0, perch.z); showPop(next, t, T0(19) + 0.8, 1e9);
    } else next.visible = false;
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const shot = (t0, p0, l0, p1, l1, o = {}) => dir.add({ t0, from: { pos: p0, look: l0 }, to: { pos: p1, look: l1 }, ...o });
  const orbit = (t0, center, radius, radius2, height, height2, a0, a1, lookY, o = {}) => dir.add({ t0, orbit: { center, radius, radius2, height, height2, a0, a1, lookY }, push: 0, ...o });
  const perch0 = V3(-0.8, 4.7, 1.8);
  shot(0, [4, -4.3, 50], [1, -3, 0], [2.2, -3.7, 11], [0, -2.2, 0], { ease: ease.linear, push: 0, drift: 0.5 });
  orbit(T0(1), [CAB.x, CAB.y, CAB.z], 18, 12, 5, 2.2, 0.95, -0.55, 1.5, { drift: 0 });
  shot(T0(2), cabL(3.5, 2.8, -11), cabL(0, 1.6, 0), cabL(0.3, 1.9, -3.6), cabL(0, 1.6, 0), { push: 0.05, drift: 0.5 });
  shot(T0(3), cabL(-0.5, 1.75, 1.9), cabL(0.6, 1.5, -12), cabL(0.3, 1.7, 0.9), cabL(0.2, 1.5, -12), { push: 0.0, drift: 0.04 });
  orbit(T0(4), [-4, 8, -7], 40, 18, -4, 3, 1.05, -0.2, 0.5, { ease: ease.linear });
  shot(T0(6), [7, 1.8, 5.5], [-4, 0.8, -10], [-2.5, 1.6, -7], [-6, 0.6, -15], { push: 0.02, drift: 0.7 });
  orbit(T0(7), [-3, 3, -5], 27, 15, 6, 1.5, 1.15, 0.3, 0.5);
  orbit(T0(8), [-11.6, 4.2, -11], 8, 4.4, 4.6, 2.3, 0.3, 1.95, 0.1, { ease: ease.linear });
  shot(T0(9), [17, 4.6, 1.5], [8, 2.8, -4], [11, 7.5, 10], [-1, 3.3, -0.5], { drift: 0.5 });
  shot(T0(10), [21, 6.5, -4], [-1, 3.0, -0.5], [12, 4.0, 4.5], [-1, 2.9, -0.5], { push: 0.1, drift: 0.8 });
  orbit(T0(11), [-3, 2.6, -0.5], 14, 8, -1.2, -0.7, 1.2, -0.6, 0.1, { ease: ease.linear });
  shot(T0(13), [15, 15, 9], [-6, 10, -8], [-4.3, 11.4, -5.3], [-8.2, 10.9, -9.2], { ease: ease.linear, push: 0.05, drift: 0.7 });
  orbit(T0(15), [5, 1.5, -6.3], 9.5, 6, 4, 1.6, 1.5, -0.1, 0.2, { ease: ease.linear });
  shot(T0(16), [8, 2.8, 3], [6.5, 0.3, -4], [8.5, -1.0, 8.5], [6.2, -4.2, 1.8], { push: 0.03, drift: 0.15 });
  shot(T0(17), [10, 21, -46], [-20, 6, -18], [-2, 13, -35], [-20, 7, -18], { drift: 0.7 });
  shot(T0(18), [38, -1.5, 46], [-3, 5, -6], [13, 1, 16], [-3, 7, -6], { push: 0, drift: 0.8 });
  orbit(T0(19), perch0.toArray(), 8, 4.5, 1.4, 0.5, -0.25, 1.5, 0.3, { ease: ease.linear });

  // forest: keep trees off every camera path (sampled), so close shots are never blocked
  const camPts = [];
  for (let t = 0; t < timing.duration; t += 0.1) { dir.apply(t); camPts.push(camera.position.toArray()); }
  plantForest(camPts.map(p => [p, p]));

  // framing check: warn about blocked shots (static geometry)
  scene.updateMatrixWorld(true);
  const occ = []; [house, piers, cabin].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
  dir.shots.forEach((s, i) => s.from && [s.from, s.to].forEach(e => { if (!kit.isClear(occ, e.pos, e.look, 2.5)) console.error(`fallingwater: shot ${i} may be blocked at ${e.pos}`); }));

  dir.punch([T0(2), T0(4), tFifteen, tTwice, tSeven, T0(11), t2002, tFall, T0(18) + 0.6].map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.4, T0(1) + 0.15, T0(5) + 0.8, tFifteen, T0(8) + 1.2, T0(9) + 0.4, T0(9) + 1.3, tTwice, tSeven, t2002, T0(15) + 1.0, tFall - 0.1, T0(17) + 0.5, T0(18) + 0.6, T0(19) + 0.8].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(7) + 1.1, type: 'thud' }, { t: T0(12) + D(12) * 0.55, type: 'ding' }, { t: tOpen + 0.3, type: 'ding' }, { t: tFall + 0.55, type: 'thud' });

  console.error(`fallingwater: tower layers ${TL.length} (rebuild from ${TL0})`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
