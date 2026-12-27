// Amphibious houses at Maasbommel (river Maas floodplain, NL) — scene + shot list.
// One block per script sentence (T0(i) = start of sentence i).
import { withFollow, screenPlace, toScreen, inst, setRod, unitRod } from './lib.js';

const DEBUG = false;   // logs Gus's screen box in the final shot (console.error) when true

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wt = (re, i, d = 1) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.05 && re.test(w.w)); return w ? w.s : T0(i) + d; };
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _c = new THREE.Color(), _e = new THREE.Euler();

  // ---------------- land: floodplain, river channel, far bank, dike, village ----------------
  const grassM = kit.mat(0x9ccf7a, { unique: true });
  kit.box(scene, [800, 4, 80], 0, [0, -4, 15], { material: grassM });                 // floodplain z -25..55, top y 0
  kit.box(scene, [800, 0.2, 130], 0x7d8f6a, [0, -4.2, -90]);                          // river bed
  kit.box(scene, [800, 5, 260], 0, [0, -4, -285], { material: grassM });              // far bank top y 1
  const bank = kit.box(scene, [800, 1.2, 12], 0x8fbf6a, [0, -4, -160]); void bank;
  // dike (trapezoid, top y 8 at z 62..68) with a road on top
  {
    const sh = new THREE.Shape([[48, 0], [62, 8], [68, 8], [80, 0]].map(([z, y]) => new THREE.Vector2(z, y)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: 800, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(400, 0, 0);
    const m = new THREE.Mesh(g, kit.mat(0x92c870)); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    kit.box(scene, [800, 0.1, 5], 0x6c6f73, [0, 8, 65]).castShadow = false;
  }
  kit.box(scene, [800, 0.2, 200], 0, [0, -0.2, 175], { material: grassM });             // land behind the dike
  // water: one plane, level lv (normal river -1; floods the floodplain above 0)
  const waterM = kit.mat(P.water, { roughness: 0.3, metalness: 0.1, unique: true, transparent: true, opacity: 0.8 });
  const waterGeo = new THREE.PlaneGeometry(800, 220); waterGeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(waterGeo, waterM); water.position.set(0, -1, -45); water.receiveShadow = true; scene.add(water);
  let lv = -1;

  // reeds along the river bank (instanced, dense: the hook skims through them)
  const rR = rng(21), reedPos = [];
  for (let x = -220; x < 220; x += 0.55) for (let k = 0; k < 4; k++) { const z = -27.5 + rR() * 7; if (rR() < 0.8) reedPos.push([x + rR() * 0.5, z, 2.0 + rR() * 1.8, (rR() - 0.5) * 0.35, (rR() - 0.5) * 0.35, rR()]); }
  const stemGeo = new THREE.BoxGeometry(0.07, 1, 0.07); stemGeo.translate(0, 0.5, 0);
  const stems = inst(scene, stemGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), reedPos.length, false);
  const heads = inst(scene, new THREE.BoxGeometry(0.16, 0.45, 0.16), kit.mat(0x8a6a3a), reedPos.length, false);
  const reedY = z => (z < -25 ? -2.2 : 0);
  reedPos.forEach(([x, z, h, ax, az, c], i) => {
    const y0 = reedY(z);
    _e.set(ax, 0, az); _q.setFromEuler(_e); _m4.compose(V3(x, y0, z), _q, V3(1, h - y0 * 0.6, 1)); stems.setMatrixAt(i, _m4);
    stems.setColorAt(i, _c.set(c < 0.4 ? 0x7fa64a : c < 0.8 ? 0x95b357 : 0xb7b060));
    const top = V3(0, h - y0 * 0.6, 0).applyQuaternion(_q).add(V3(x, y0, z));
    _m4.compose(top, _q, V3(1, 1, 1)); heads.setMatrixAt(i, _m4);
  });
  // grass tufts on the floodplain + dike
  const rG = rng(77), tuftPos = [];
  while (tuftPos.length < 7000) { const x = -160 + rG() * 320, z = -20 + rG() * 72; if (Math.abs(x) < 62 && z > -4 && z < 42) { if (rG() < 0.8) continue; } tuftPos.push([x, z, 0.35 + rG() * 0.5, rG()]); }
  const tufts = inst(scene, new THREE.ConeGeometry(0.22, 0.7, 4), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), tuftPos.length, false);
  tuftPos.forEach(([x, z, sc, c], i) => { _m4.compose(V3(x, 0.3 * sc, z), _q.identity(), V3(sc, sc, sc)); tufts.setMatrixAt(i, _m4); tufts.setColorAt(i, _c.set(c < 0.5 ? 0x5f9a43 : c < 0.8 ? 0x77ad52 : 0xb9c96a)); });
  // pollard willows on the floodplain, trees on the far bank and behind the dike
  const rT = rng(8);
  for (let n = 0; n < 40; n++) { const x = (rT() < 0.5 ? -1 : 1) * (70 + rT() * 120), z = -14 + rT() * 60; kit.tree(scene, [x, 0, z], 1.2 + rT() * 0.8); }
  for (let n = 0; n < 90; n++) kit.tree(scene, [-300 + rT() * 600, 1, -175 - rT() * 120], 1.5 + rT() * 1.4);
  for (let n = 0; n < 50; n++) kit.tree(scene, [-260 + rT() * 520, 0, 85 + rT() * 90], 1.4 + rT());
  // village behind the dike: brick houses, church tower
  const rH = rng(9), brick = [0xa8553f, 0xb8664a, 0x8f4a3a, 0xc27a56], roofC = [0x3a3f47, 0x7a3b2e, 0x4b4f55];
  const gable = (parent, x, z, w, d, h, ry, col, rc) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
    kit.box(g, [w, h, d], col, [0, 0, 0]);
    const geo = new THREE.CylinderGeometry(w * 0.6, w * 0.6, d + 0.4, 3); geo.rotateX(-Math.PI / 2);
    const rf = new THREE.Mesh(geo, kit.mat(rc)); rf.position.set(0, h + w * 0.15, 0); rf.scale.set(1.0, 0.55, 1); rf.castShadow = true; g.add(rf);
    return g;
  };
  for (let n = 0; n < 60; n++) { const x = -230 + (n % 15) * 32 + rH() * 8, z = 92 + Math.floor(n / 15) * 22 + rH() * 6; gable(scene, x, z, 6 + rH() * 3, 8, 4 + rH() * 3, (rH() - 0.5) * 0.3, brick[Math.floor(rH() * 4)], roofC[Math.floor(rH() * 3)]); }
  {
    const ch = new THREE.Group(); ch.position.set(-34, 0, 112); scene.add(ch);
    kit.box(ch, [7, 26, 7], 0x9a5a44, [0, 0, 0]);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(5, 14, 4), kit.mat(0x3a3f47)); sp.position.y = 33; sp.rotation.y = Math.PI / 4; sp.castShadow = true; ch.add(sp);
    kit.box(ch, [12, 11, 22], 0x9a5a44, [0, 0, 14]);
  }

  // traffic on the dike: cars, cyclists
  const cars = [];
  for (let n = 0; n < 9; n++) cars.push({ c: kit.car(scene, [0, 8, 0], P.cars[n % P.cars.length]), x0: n * 90, v: n % 2 ? 13 : -11, z: 65 + (n % 2 ? -1.2 : 1.2) });
  const bikes = [];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [1.7, 0.08, 0.1], 0x222222, [0, 0.55, 0]);
    for (const dx of [-0.65, 0.65]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.05, 6, 14), kit.mat(0x222222)); w.position.set(dx, 0.34, 0); g.add(w); }
    const p = kit.person(g, [0, 0.45, 0], 0.85); p.rotation.z = -0.15;
    bikes.push({ g, x0: n * 110, v: n % 2 ? 5 : -5.5 });
  }
  // cows on the far bank
  const cows = [], rC = rng(12);
  for (let n = 0; n < 12; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [2.0, 1.0, 0.9], 0xf4f1ea, [0, 0.7, 0]); kit.box(g, [0.9, 0.5, 0.92], 0x2b2b2b, [0.3, 0.95, 0]); kit.box(g, [0.6, 0.55, 0.6], 0xf4f1ea, [1.2, 1.15, 0]);
    for (const [dx, dz] of [[0.7, 0.3], [0.7, -0.3], [-0.7, 0.3], [-0.7, -0.3]]) kit.box(g, [0.18, 0.7, 0.18], 0x2b2b2b, [dx, 0, dz]);
    const x = -120 + rC() * 240, z = -170 - rC() * 40; g.position.set(x, 1, z); g.rotation.y = rC() * 6; cows.push({ g, x, ph: rC() * 6 });
  }
  // barges on the river
  const barges = [];
  for (let n = 0; n < 3; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [38, 2.2, 7], n % 2 ? 0x3a3f47 : 0x2f4f6b, [0, -1.4, 0]);
    kit.box(g, [6, 3.5, 6], 0xf1ece2, [-15, 0.8, 0]); kit.box(g, [6.4, 0.3, 6.4], 0x3a3f47, [-15, 4.3, 0]);
    const cc = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0];
    for (let k = 0; k < 6; k++) kit.box(g, [4.6, 2.4, 2.6], cc[(k + n) % 4], [-8 + k * 4.8, 0.8, k % 2 ? 1.4 : -1.4]);
    barges.push({ g, x0: n * 260, v: n % 2 ? 4.5 : -3.8, z: -95 + (n % 2 ? -14 : 12) });
  }
  // ducks + ripples
  const ducks = [], rD = rng(3);
  for (let n = 0; n < 12; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [0.6, 0.3, 0.35], n % 3 ? 0x7a5a3a : 0x3f6b3a, [0, 0, 0]); kit.box(g, [0.22, 0.25, 0.22], n % 3 ? 0x6b4a32 : 0x2f6b4a, [0.32, 0.25, 0]); kit.box(g, [0.14, 0.06, 0.1], 0xf2b632, [0.48, 0.28, 0]);
    ducks.push({ g, cx: -40 + rD() * 80, cz: -36 - rD() * 20, r: 2 + rD() * 4, w: (rD() < 0.5 ? -1 : 1) * (0.25 + rD() * 0.2), ph: rD() * 6 });
  }
  const ripples = [], rRp = rng(14);
  for (let n = 0; n < 50; n++) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 24), kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.5 }));
    m.rotation.x = -Math.PI / 2; m.castShadow = false; scene.add(m);
    ripples.push({ m, x: -70 + rRp() * 140, z: -30 - rRp() * 50, zf: -16 + rRp() * 50, ph: rRp() * 3, s: 1.5 + rRp() * 2 });
  }
  // current streaks (S8)
  const streaks = []; for (let n = 0; n < 40; n++) { const m = kit.box(scene, [2.4, 0.03, 0.12], 0xffffff, [0, 0, 0], { center: true }); m.castShadow = false; m.visible = false; streaks.push({ m, x0: (n * 37) % 80 - 40, z: -14 + (n * 13) % 40 }); }

  // ---------------- amphibious houses ----------------
  const hullM = kit.mat(0x9b9a95), whiteM = kit.mat(0xf1efe8), cladM = kit.mat(0x6f5644), roofM = kit.mat(0x3a3f47), glassM = kit.mat(0x2d3a46, { roughness: 0.3 });
  const steelM = kit.mat(0x8e959c, { metalness: 0.4, roughness: 0.5 }), frameM = kit.mat(0xd9b27a), darkIn = kit.mat(0xf3d9a6, { emissive: 0x6b5030, emissiveIntensity: 0.45 });
  const HW = 6.4, HD = 9.2, HH = 1.6, F1 = 2.7, F2 = 2.6;      // unit width, hull depth/height, floor heights
  const ZF = -HD / 2;                                          // front (river side) face of the hull, local
  const makeUnit = (parent, s, withWin) => {
    const u = new THREE.Group(); u.position.x = s * HW / 2; parent.add(u);
    const hull = new THREE.Group(); u.add(hull);
    kit.box(hull, [HW, 0.25, HD], 0, [0, 0, 0], { material: hullM });
    kit.box(hull, [HW, HH, 0.25], 0, [0, 0, ZF + 0.125], { material: hullM });
    kit.box(hull, [HW, HH, 0.25], 0, [0, 0, -ZF - 0.125], { material: hullM });
    kit.box(hull, [0.25, HH, HD], 0, [HW / 2 - 0.125, 0, 0], { material: hullM });
    kit.box(hull, [0.25, HH, HD], 0, [-HW / 2 + 0.125, 0, 0], { material: hullM });
    const lid = kit.box(u, [HW, 0.2, HD], 0, [0, HH - 0.2, 0], { material: hullM });
    const up = new THREE.Group(); up.position.y = HH; u.add(up);
    kit.box(up, [HW - 0.4, F1, HD - 0.6], 0, [0, 0, 0], { material: whiteM });
    kit.box(up, [3.4, 2.0, 0.08], 0, [-s * 0.8, 0.25, ZF + 0.28], { material: glassM });
    kit.box(up, [1.0, 2.1, 0.08], 0x3a3f47, [s * 2.0, 0, ZF + 0.28]);
    // upper floor: timber box; front wall built around a real window opening (left unit) so a resident can look out
    const upper = new THREE.Group(); upper.position.y = F1; up.add(upper);
    const wx = -s * (HW / 2 - 1.3), ww = 1.4, wy0 = 0.8, wy1 = 2.2;
    if (withWin) {
      kit.box(upper, [HW - 0.2, F2, HD - 0.2 - 0.8], 0, [0, 0, 0.4], { material: cladM });
      const zf = ZF + 0.1 + 0.1, xl = -(HW - 0.2) / 2, xr = (HW - 0.2) / 2;
      kit.box(upper, [HW - 0.2, wy0, 0.2], 0, [0, 0, zf], { material: cladM });
      kit.box(upper, [HW - 0.2, F2 - wy1, 0.2], 0, [0, wy1, zf], { material: cladM });
      kit.box(upper, [wx - ww / 2 - xl, wy1 - wy0, 0.2], 0, [(xl + wx - ww / 2) / 2, wy0, zf], { material: cladM });
      kit.box(upper, [xr - wx - ww / 2, wy1 - wy0, 0.2], 0, [(xr + wx + ww / 2) / 2, wy0, zf], { material: cladM });
      for (const sx of [xl + 0.1, xr - 0.1]) kit.box(upper, [0.2, F2, 0.8], 0, [sx, 0, ZF + 0.5], { material: cladM });
      kit.box(upper, [ww, wy1 - wy0, 0.02], 0, [wx, wy0, ZF + 0.1 + 0.8 - 0.02], { material: darkIn });
      for (const [a, b, c, d] of [[ww + 0.2, 0.1, 0, wy0 - 0.05], [ww + 0.2, 0.1, 0, wy1 - 0.05], [0.1, wy1 - wy0, -ww / 2, wy0], [0.1, wy1 - wy0, ww / 2, wy0]]) kit.box(upper, [a, b, 0.24], 0, [wx + c, d, zf], { material: whiteM });
    } else {
      kit.box(upper, [HW - 0.2, F2, HD - 0.2], 0, [0, 0, 0], { material: cladM });
      kit.box(upper, [ww, wy1 - wy0, 0.08], 0, [wx, wy0, ZF + 0.08], { material: glassM });
    }
    kit.box(upper, [1.6, 1.4, 0.08], 0, [s * 1.4, 0.8, ZF + 0.08], { material: glassM });
    const rf = kit.box(upper, [HW + 0.4, 0.25, HD + 0.6], 0, [0, F2 - 0.05, 0], { material: roofM }); rf.rotation.z = s * 0.14;
    let resident = null, arm = null;
    if (withWin) {
      resident = kit.person(upper, [wx, 0.05, ZF + 0.55], 0.95); resident.visible = false;
      arm = kit.box(resident, [0.12, 0.6, 0.12], 0x161616, [0, 0, 0], { center: true }); arm.geometry.translate(0, 0.3, 0); arm.position.set(0.3, 1.0, 0);
    }
    return { u, hull, lid, up, upper, resident, arm, win: V3(wx + s * HW / 2, HH + F1 + (wy0 + wy1) / 2, ZF) };
  };
  const PZ = 5.4;                                          // post offset front/back of the party wall line
  const makePair = (x, z, hero = false) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const L = makeUnit(g, -1, hero), R = makeUnit(g, 1, false);
    const brackets = new THREE.Group(); g.add(brackets);
    for (const sz of [-1, 1]) {
      kit.box(brackets, [0.5, 0.5, PZ - HD / 2 + 0.1], 0, [0, 0.6, sz * (HD / 2 + (PZ - HD / 2) / 2)], { material: steelM });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.1, 6, 16), steelM); ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.85, sz * PZ); ring.castShadow = true; brackets.add(ring);
    }
    // terrace + fence in front, path to the door
    kit.box(g, [HW * 2, 0.12, 1.4], 0xb08a60, [0, HH - 0.02, ZF - 0.7]);
    const posts = [-1, 1].map(sz => { const p = unitRod(scene, 0.22, steelM, 10); p.position.set(x, 0, z + sz * PZ); p.scale.set(1, 9.5, 1); const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 10), steelM); cap.position.y = 1.0; p.add(cap); cap.scale.set(1, 1 / 9.5, 1); cap.position.y = 1; return p; });
    return { g, L, R, brackets, posts, x, z, ph: x * 0.13 + z * 0.07, hero };
  };
  const HX = 0, HZ = 8;
  const pairs = [];
  const hero = makePair(HX, HZ, true); pairs.push(hero);
  for (const x of [-50, -25, 25, 50]) pairs.push(makePair(x, HZ));
  for (const x of [-37.5, -12.5, 12.5, 37.5]) pairs.push(makePair(x, 30));
  const POST_H = 9.5, POST_TOP = V3(HX, POST_H + 0.06, HZ - PZ);
  // utility box + rigid pipes (S10) and flexible coils (S11) behind the hero's left unit
  const UZ = HZ + HD / 2 + 0.9, UX = [-4.0, -3.2, -2.4], UC = [0x3d8fe0, 0xf2c14e, 0x7a5236];
  kit.box(scene, [2.6, 0.6, 1.0], 0x5b6168, [-3.2, 0, UZ]);
  const pipeM = UC.map(c => kit.mat(c));
  const rigidLo = UX.map((x, k) => unitRod(scene, 0.11, pipeM[k])), rigidHi = UX.map((x, k) => unitRod(scene, 0.11, pipeM[k]));
  const coilGeo = (() => { const pts = []; for (let i = 0; i <= 160; i++) { const a = i / 160 * Math.PI * 2 * 7; pts.push(V3(Math.cos(a) * 0.22, i / 160, Math.sin(a) * 0.22)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 320, 0.05, 6); })();
  const coils = UX.map((x, k) => { const m = new THREE.Mesh(coilGeo, pipeM[k]); m.castShadow = true; m.position.set(x, 0.6, UZ); m.visible = false; scene.add(m); return m; });
  const sprays = []; for (let n = 0; n < 30; n++) { const d = kit.box(scene, [0.13, 0.13, 0.13], [0xbfe6f7, 0xffe27a, 0x8a6a4a][n % 3], [0, 0, 0], { center: true }); d.castShadow = false; d.visible = false; sprays.push(d); }
  const dim = unitRod(scene, 0.07, kit.mat(0xff6b3d)); dim.visible = false;          // rise dimension (S7)
  // rear garden behind the hero pair: fence, shrubs, bins, bike, washing line (S10–S11 detail)
  const rgR = rng(41);
  for (let x = -8; x <= 6; x += 0.9) kit.box(scene, [0.12, 1.0, 0.12], 0xf1ece2, [x, 0, UZ + 4.2]);
  kit.rod(scene, [-8, 0.85, UZ + 4.2], [6, 0.85, UZ + 4.2], 0.05, 0xf1ece2);
  for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4 + rgR() * 0.45, 0), kit.mat(rgR() < 0.5 ? 0x6b8f3e : 0x5f9a43)); m.position.set(-8 + rgR() * 14, 0.35, UZ + 3.4 + rgR() * 0.6); m.castShadow = true; scene.add(m); }
  for (const [x, c] of [[-9.6, 0x3a6b4a], [-8.9, 0x3a3f47]]) { kit.box(scene, [0.6, 1.0, 0.6], c, [x, 0, UZ + 3.6]); kit.box(scene, [0.64, 0.08, 0.64], 0x222222, [x, 1.0, UZ + 3.6]); }
  const lineA = V3(1.2, 2.0, UZ + 1.2), lineB = V3(5.6, 2.0, UZ + 2.6);
  for (const p of [lineA, lineB]) kit.box(scene, [0.1, 2.0, 0.1], 0x8e959c, [p.x, 0, p.z]);
  kit.rod(scene, lineA.toArray(), lineB.toArray(), 0.02, 0xdddddd);
  const cloths = [0xe86a5c, 0xffffff, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff].map((c, i) => { const g = new THREE.Group(); g.position.copy(lineA.clone().lerp(lineB, (i + 0.7) / 6.4)); g.rotation.y = -Math.atan2(lineB.z - lineA.z, lineB.x - lineA.x); scene.add(g); const m = kit.box(g, [0.55, 0.7, 0.03], c, [0, -0.72, 0]); m.castShadow = true; return g; });
  { const g = new THREE.Group(); g.position.set(6.6, 0, UZ + 3.2); g.rotation.y = 0.4; scene.add(g); kit.box(g, [1.7, 0.08, 0.1], 0x222222, [0, 0.55, 0]); for (const dx of [-0.65, 0.65]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.05, 6, 14), kit.mat(0x222222)); w.position.set(dx, 0.34, 0); g.add(w); } }
  const gTuft = []; while (gTuft.length < 500) gTuft.push([-9 + rgR() * 16, UZ + 0.8 + rgR() * 6, 0.3 + rgR() * 0.4, rgR()]);
  const gtm = inst(scene, new THREE.ConeGeometry(0.2, 0.6, 4), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), gTuft.length, false);
  gTuft.forEach(([x, z, sc, c], i) => { _m4.compose(V3(x, 0.3 * sc, z), _q.identity(), V3(sc, sc, sc)); gtm.setMatrixAt(i, _m4); gtm.setColorAt(i, _c.set(c < 0.5 ? 0x5f9a43 : c < 0.8 ? 0x77ad52 : 0xb9c96a)); });
  // gulls over the floodplain (final shots)
  const gulls = []; for (let n = 0; n < 6; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [0.7, 0.18, 0.22], 0xffffff, [0, 0, 0], { center: true }); const wl = [-1, 1].map(sd => { const w = kit.box(g, [0.3, 0.04, 0.8], 0xe8e8e8, [0, 0, 0], { center: true }); w.geometry.translate(0, 0, sd * 0.4); return w; }); gulls.push({ g, wl, ph: n * 1.7, r: 9 + n * 2.2, h: 12 + (n % 3) * 1.5 }); }
  // timber frame (S13) on the hero's left unit
  const frame = new THREE.Group(); hero.L.up.add(frame); const studs = [];
  {
    const add = (sz, pos) => { const b = kit.box(frame, sz, 0, pos, { material: frameM }); studs.push(b); };
    for (const lvl of [0, F1]) {
      for (let x = -2.9; x <= 2.91; x += 1.16) { add([0.14, lvl ? F2 : F1, 0.14], [x, lvl, -4.2]); add([0.14, lvl ? F2 : F1, 0.14], [x, lvl, 4.2]); }
      for (let z = -3.0; z <= 3.01; z += 1.2) { add([0.14, lvl ? F2 : F1, 0.14], [-2.9, lvl, z]); add([0.14, lvl ? F2 : F1, 0.14], [2.9, lvl, z]); }
      const top = lvl + (lvl ? F2 : F1);
      add([6.0, 0.16, 0.16], [0, top - 0.16, -4.2]); add([6.0, 0.16, 0.16], [0, top - 0.16, 4.2]);
      add([0.16, 0.16, 8.6], [-2.9, top - 0.16, 0]); add([0.16, 0.16, 8.6], [2.9, top - 0.16, 0]);
    }
  }
  frame.visible = false;
  // crane that sets the hull down (S12)
  const crn = kit.crane(scene, [-24, 26], 26, 34); crn.group.visible = false;

  // floating houses in the river (always afloat), with a floating jetty
  const floaters = [];
  for (let n = 0; n < 5; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [7, 1.2, 9], 0x8e8b84, [0, -0.9, 0]);
    kit.box(g, [6.4, 2.7, 8.4], n % 2 ? 0xe8e4da : 0xdfe7ea, [0, 0.3, 0]);
    kit.box(g, [6.6, 2.3, 8.6], n % 2 ? 0x5d6b7a : 0x7a5c44, [0, 3.0, 0]);
    kit.box(g, [3.2, 1.9, 0.08], 0, [-1, 0.6, 4.25], { material: glassM });
    kit.box(g, [3.2, 1.9, 0.08], 0, [1, 0.6, -4.25], { material: glassM });
    const r = kit.box(g, [7.2, 0.25, 9.4], 0, [0, 5.4, 0], { material: roofM }); r.rotation.z = 0.12;
    floaters.push({ g, x: -48 + n * 24, z: -42, ph: n * 1.3 });
  }
  const jetty = new THREE.Group(); scene.add(jetty);
  kit.box(jetty, [110, 0.3, 2.2], 0xb08a60, [0, 0, -35.5]);
  for (const x of [-48, 0, 48]) kit.box(jetty, [2.2, 0.3, 12], 0xb08a60, [x + 4.5, 0, -30.5]);
  for (let x = -54; x <= 54; x += 6) { const p = kit.box(scene, [0.3, 6, 0.3], 0x4a3a2c, [x, -4, -34.2]); p.castShadow = false; }

  // ---------------- naive versions (S1–S4) ----------------
  const naive = new THREE.Group(); scene.add(naive);
  const naiveH = [[-6, 0xb8664a, 0x7a3b2e], [7, 0xa8553f, 0x3a3f47]].map(([x, col, rc]) => {
    const g = new THREE.Group(); g.position.set(x, 0, HZ); naive.add(g);
    const h = gable(g, 0, 0, 8, 9, 5.2, 0, col, rc);
    kit.box(h, [3, 1.8, 0.1], 0, [-1.5, 0.9, -4.55], { material: glassM });
    kit.box(h, [1.6, 1.3, 0.1], 0, [1.8, 3.4, -4.55], { material: glassM });
    kit.box(h, [1.1, 2.1, 0.1], 0x3a3f47, [2.2, 0, -4.55]);
    const legs = [[-3.6, -4.2], [3.6, -4.2], [-3.6, 4.2], [3.6, 4.2], [0, -4.2], [0, 4.2]].map(([a, b]) => { const r = unitRod(g, 0.2, kit.mat(0x6b6f74)); r.position.set(a, 0, b); r.visible = false; return r; });
    return { g, h, legs };
  });
  // garden fences
  for (let x = -12; x <= 13; x += 1.2) kit.box(naive, [0.12, 0.9, 0.12], 0xf1ece2, [x, 0, HZ - 9]);
  kit.box(naive, [25, 0.1, 0.08], 0xf1ece2, [0.5, 0.8, HZ - 9]);
  const naivePeople = kit.crowd(naive, 4, [-10, HZ - 8, 10, HZ - 5.5], 0, 33);
  // stairs (S4) up to the left stilt house door
  const STAIR_N = 24, stairs = new THREE.Group(); naive.add(stairs); stairs.visible = false;
  const stairP = k => V3(-3.8, (k + 1) * 0.25, HZ - 4.6 - 9 + (k + 0.5) * 0.375);
  for (let k = 0; k < STAIR_N; k++) { const p = stairP(k); kit.box(stairs, [1.3, 0.12, 0.42], 0xb08a60, [p.x, p.y - 0.12, p.z]); }
  kit.rod(stairs, [-3.15, 1.1, HZ - 13.6], [-3.15, 7.1, HZ - 4.6], 0.05, 0x6b6f74);
  kit.rod(stairs, [-4.45, 1.1, HZ - 13.6], [-4.45, 7.1, HZ - 4.6], 0.05, 0x6b6f74);
  for (let k = 0; k < 6; k++) { const a = stairP(k * 4); kit.box(stairs, [0.12, a.y + 0.1, 0.12], 0x6b6f74, [-3.15, 0, a.z]); kit.box(stairs, [0.12, a.y + 0.1, 0.12], 0x6b6f74, [-4.45, 0, a.z]); }
  const climber = kit.person(scene, [0, 0, 0], 1.0); climber.visible = false;
  const bags = [-1, 1].map(s => kit.box(climber, [0.35, 0.4, 0.2], 0xf2b632, [0.38 * s, 0.35, 0], { center: true }));
  void bags;
  // fish (S2)
  const fish = []; for (let n = 0; n < 7; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [0.7, 0.3, 0.16], n % 2 ? 0xff8a2b : 0xf2b632, [0, 0, 0], { center: true }); const tl = kit.box(g, [0.3, 0.32, 0.06], 0xff6b3d, [-0.45, 0, 0], { center: true }); tl.rotation.y = 0; g.visible = false; fish.push({ g, ph: n * 0.9, x: -10 + n * 3.2, z: HZ - 6.6 + (n % 3) * 0.6 }); }

  // walkers on the street path (dry times)
  const walkers = [];
  for (let n = 0; n < 10; n++) walkers.push({ p: kit.person(scene, [0, 0, 0], 1.0), ph: n * 11.3, v: (n % 2 ? 1 : -1) * (1.2 + (n % 3) * 0.15), z: -0.6 + (n % 2) * 1.2 });
  kit.box(scene, [130, 0.06, 2.6], 0xd8cfbe, [0, 0, 0]).castShadow = false;

  // Gus
  const GS = 0.55, GF = 0.5, gus = kit.pigeon(scene, GS); gus.visible = false;

  // ---------------- overlays ----------------
  const lab = (txt, h = 2) => kit.label(scene, txt, [0, 0, 0], h);
  const L = {
    warn: kit.label(scene, '!', [0, 0, 0], 4, { color: '#ff4a2e', stroke: '#ffffff' }),
    hollow: lab('HOLLOW CONCRETE BOX'),
    rise: lab('UP TO 5.5 m'),
    posts: lab('2 STEEL POSTS PER PAIR'),
    util: lab('WATER · POWER · SEWAGE'),
    flex: lab('FLEXIBLE PIPES'),
    tons: lab('OVER 70 t'),
    timber: lab('LIGHT TIMBER FRAME'),
    floatL: lab('14 FLOATING'),
    amphL: lab('32 AMPHIBIOUS'),
    jan: lab('JANUARY 2011'),
    title: kit.label(scene, 'AMPHIBIOUS HOUSES', [0, 0, 0], 4),
    sub: kit.label(scene, 'Maasbommel, Netherlands', [0, 0, 0], 2, { weight: 700 }),
  };
  const B = { phew: kit.bubble(scene, 'Phew...', [0, 0, 0], 3), hi: kit.bubble(scene, '...hi?', [0, 0, 0], 3), morning: kit.bubble(scene, 'Morning!', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  Object.values(L).concat(Object.values(B)).forEach(o => (o.visible = false));
  const pk = (t, t0, d = 0.4) => (t < t0 ? 0 : prog(t, t0, d, ease.back));
  const shownL = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, frac, pk(t, a)); else o.visible = false; };
  const bubbleAt = (o, t, a, b, wp, cam, frac = 0.07) => {
    if (!(t >= a && t < b)) { o.visible = false; return; }
    let [x, y] = toScreen(wp, cam); x = clamp(x, -0.8, 0.5);
    if (y > -0.2 - 2 * frac && y < 0.22) y = y > -0.05 ? 0.22 : -0.22 - 2 * frac;
    y = clamp(y, -0.92, 0.9 - 2 * frac);
    screenPlace(o, cam, x, y, frac, pk(t, a));
  };

  // ---------------- timeline ----------------
  const DRAFT = 0.8, riseOf = l => clamp(l - DRAFT, 0, 6);
  const levelAt = t => {
    if (inS(t, 2)) return lerp(-1, 2.2, prog(t, T0(2) + 0.3, 2.4));
    if (inS(t, 3)) return 2.2;
    if (inS(t, 7)) return lerp(-1, 6.3, prog(t, T0(7) + 0.4, D(7) - 0.4, ease.inOut));
    if (inS(t, 8)) return 3.5;
    if (inS(t, 9)) return 3.5 + 1.3 * Math.sin((t - T0(9) - 1.6) * 2.2) * prog(t, T0(9) + 1.6, 0.6);
    if (inS(t, 10)) return lerp(-1, 1.4, prog(t, T0(10) + 1.6, 1.8));
    if (inS(t, 11)) return lerp(-1, 3.4, prog(t, T0(11) + 0.3, D(11) - 0.3, ease.inOut));
    if (inS(t, 14)) return lerp(-1, 5.0, prog(t, T0(14) + 0.3, 2.9, ease.inOut));
    if (inS(t, 16)) return lerp(-1, 3.6, prog(t, T0(16) + 0.4, D(16) - 0.4, ease.inOut));
    if (t >= T0(17)) return 2.6 + 0.15 * Math.sin((t - T0(17)) * 0.9);
    return -1;
  };
  const gusAt = t => {        // S14 position on the post top / small hop back
    const tHi = T0(14) + 3.0, hop = t > tHi ? Math.sin(clamp((t - tHi) / 0.5) * Math.PI) * 0.6 : 0;
    return V3(POST_TOP.x + (t > tHi ? 0.25 * prog(t, tHi, 0.5) : 0), POST_TOP.y + hop, POST_TOP.z);
  };
  on(t => {
    const gk = prog(t, T0(17) - 0.3, 1.6); setGolden(gk);
    lv = levelAt(t); water.position.y = lv; waterM.opacity = inS(t, 10, 11) ? 0.55 : 0.8;
    const r0 = riseOf(lv);

    // naive houses (S1–S4)
    naive.visible = t >= T0(1) && t < T0(5);
    naiveH.forEach((n, k) => {
      const pop = prog(t, T0(1) + 0.2 + k * 0.35, 0.5, ease.back); n.h.scale.set(1, Math.max(0.01, pop), 1);
      const st = inS(t, 3) ? prog(t, T0(3) + 0.3, 1.4, ease.out) : t >= T0(4) ? 1 : 0;
      const sy = 6 * st; n.h.position.y = sy;
      n.legs.forEach(l => { l.visible = st > 0.01; l.scale.set(1, Math.max(0.01, sy), 1); });
    });
    naivePeople.forEach((p, n) => { p.visible = lv < 0.3 && t < T0(3); p.position.y = Math.abs(Math.sin(t * 3 + n)) * 0.08; p.rotation.y = Math.sin(t + n) * 0.6; });
    stairs.visible = inS(t, 4);
    climber.visible = inS(t, 4);
    if (inS(t, 4)) { const k = clamp((t - T0(4) - 0.2) / (D(4) + 0.2)) * (STAIR_N - 6), i = Math.floor(k), f = k - i; const a = stairP(i), b = stairP(i + 1); climber.position.copy(a.lerp(b, f)); climber.position.y += Math.abs(Math.sin(t * 7)) * 0.06; climber.rotation.y = -Math.PI / 2; climber.rotation.z = 0.12; }
    fish.forEach((f, n) => {
      f.g.visible = inS(t, 2) && lv > 0.6;
      if (f.g.visible) { const ph = ((t * 0.7 + f.ph) % 1.6) / 1.6, x = f.x + ph * 4; f.g.position.set(x, lv - 0.4 + Math.max(-0.3, Math.sin(ph * Math.PI * 2) * 1.4), f.z); f.g.rotation.z = Math.cos(ph * Math.PI * 2) * 0.9; }
    });

    // amphibious pairs
    const street = t >= T0(5);
    pairs.forEach((p, n) => {
      let vis = street; if (inS(t, 5)) vis = p.hero;
      if (inS(t, 6) && !p.hero) { const pk2 = prog(t, T0(6) + 0.1 + n * 0.12, 0.5, ease.back); p.g.scale.setScalar(Math.max(0.01, pk2)); } else p.g.scale.setScalar(1);
      p.g.visible = vis;
      const bob = r0 > 0.02 ? Math.sin(t * 1.4 + p.ph) * 0.05 : 0;
      let y = r0 + bob, x = p.x, ry = 0;
      if (p.hero) {
        if (inS(t, 8)) { const k = prog(t, T0(8) + 0.2, D(8), ease.in); x += 14 * k; ry = -0.35 * k; }
        if (inS(t, 9)) { const k = prog(t, T0(9), 0.9, ease.out); x += 14 * (1 - k); ry = -0.35 * (1 - k); }
        if (inS(t, 12)) { const k = prog(t, T0(12) + 0.2, 2.2, ease.inOut); y = 0; void k; }
      }
      p.g.position.set(x, y, p.z); p.g.rotation.y = ry;
      const postsOn = t >= T0(9);
      p.brackets.visible = postsOn;
      p.posts.forEach((q, k) => { q.visible = vis && postsOn; const gr = inS(t, 9) ? prog(t, T0(9) + 0.1 + k * 0.2, 0.8, ease.out) : 1; q.scale.y = Math.max(0.01, POST_H * gr); });
    });
    // S5: hull drops in (open, hollow), lid slides, house assembles
    const H = hero;
    for (const U of [H.L, H.R]) {
      if (inS(t, 5)) {
        const d = prog(t, T0(5) + 0.1, 1.0, ease.out); U.hull.position.y = 9 * (1 - d); U.lid.visible = t > T0(5) + 1.9; U.lid.position.y = HH - 0.2 + 6 * (1 - prog(t, T0(5) + 1.9, 0.4, ease.out));
        const a = prog(t, T0(5) + 2.4, 0.5, ease.back); U.up.scale.set(1, Math.max(0.01, a), 1); U.up.visible = a > 0.01;
      } else { U.hull.position.y = 0; U.lid.visible = true; U.lid.position.y = HH - 0.2; U.up.scale.set(1, 1, 1); U.up.visible = true; }
    }
    // S12–13: crane lowers the left hull; timber frame then cladding
    crn.group.visible = inS(t, 12, 13);
    if (inS(t, 12, 13)) {
      const k = inS(t, 12) ? prog(t, T0(12) + 0.1, 2.6, ease.inOut) : 1;
      const hy = lerp(12, 0, k);
      H.L.hull.position.y = hy; H.L.lid.position.y = hy + HH - 0.2;
      const wp = V3(H.x - HW / 2, hy + HH + 0.4 + H.g.position.y, H.z); crn.aim(wp.x, wp.y, wp.z);
      const fr = inS(t, 13) ? (t - T0(13)) : -1;
      frame.visible = fr > 0;
      studs.forEach((b, i) => { const a = prog(fr, i * 0.028, 0.25, ease.back); b.scale.setScalar(Math.max(0.01, a)); b.visible = a > 0.01; });
      const clad = inS(t, 13) ? prog(t, T0(13) + 2.1, 0.9, ease.out) : 0;
      H.L.up.children.forEach(c => { if (c !== frame) c.visible = clad > 0.01; });
      H.L.upper.scale.set(1, Math.max(0.01, clad), 1);
      H.L.up.children.forEach(c => { if (c !== frame && c !== H.L.upper) c.scale.set(1, Math.max(0.01, clad), 1); });
    } else {
      frame.visible = false;
      H.L.up.children.forEach(c => { c.visible = true; if (c !== frame) c.scale.set(1, 1, 1); });
    }
    // resident in the window (S14)
    const res = H.L.resident; res.visible = inS(t, 14) && t > T0(14) + 2.2;
    if (res.visible) { H.L.arm.rotation.z = 2.6 + Math.sin(t * 9) * 0.45 * prog(t, T0(14) + 3.4, 0.3); res.rotation.y = Math.PI + Math.sin(t * 1.5) * 0.2; }

    // utilities (S10 rigid pipes snap, S11 flexible coils stretch)
    const hullTop = H.g.position.y;
    const showRigid = inS(t, 10), showCoil = t >= T0(11);
    UX.forEach((x, k) => {
      const lo = rigidLo[k], hi = rigidHi[k];
      lo.visible = hi.visible = showRigid;
      if (showRigid) {
        const mid = V3(x, 0.9, UZ - 0.45);
        setRod(lo, V3(x, 0.6, UZ), V3(x, 0.9, UZ).lerp(mid, 0.98));
        setRod(hi, V3(x, 0.9 + hullTop, UZ - 0.5), V3(x, 0.9 + hullTop, HZ + HD / 2 - 0.05));
      }
      coils[k].visible = showCoil;
      const top = hullTop + 1.0; coils[k].scale.set(1, Math.max(0.05, top - 0.6), 1);
    });
    const snap = showRigid && hullTop > 0.08;
    sprays.forEach((d, n) => {
      d.visible = snap; if (!snap) return;
      const k = n % 3, ph = ((t * 1.5 + n * 0.13) % 1); d.position.set(UX[k] + Math.sin(n * 2.1) * ph * 0.8, 0.9 + Math.sin(ph * Math.PI) * 1.2 - ph * 0.6, UZ - 0.4 - ph * 1.2 + Math.cos(n) * 0.2);
    });
    dim.visible = inS(t, 7) && r0 > 0.05; if (dim.visible) setRod(dim, V3(H.x - HW - 1.0, 0, H.z - 2), V3(H.x - HW - 1.0, r0, H.z - 2));

    // floating houses always float; jetty floats too
    floaters.forEach(f => { f.g.position.set(f.x, lv + 0.35 + Math.sin(t * 1.2 + f.ph) * 0.07, f.z); f.g.rotation.z = Math.sin(t * 0.9 + f.ph) * 0.015; });
    jetty.position.y = lv + 0.4;

    // walkers (dry), traffic, river life
    walkers.forEach((w, n) => { const L0 = 120, x = -60 + (((w.ph + w.v * t) % L0) + L0) % L0; w.p.visible = lv < -0.3 && t >= T0(5); w.p.position.set(x, Math.abs(Math.sin(t * 6 + n)) * 0.05, w.z); w.p.rotation.y = w.v > 0 ? 0 : Math.PI; });
    cars.forEach(c => { const x = -400 + (((c.x0 + c.v * t) % 800) + 800) % 800; c.c.position.set(x, 8, c.z); c.c.rotation.y = c.v > 0 ? 0 : Math.PI; });
    bikes.forEach(b => { const x = -300 + (((b.x0 + b.v * t) % 600) + 600) % 600; b.g.position.set(x, 8.05, 63.2 + (b.v > 0 ? 0 : 0.8)); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; });
    cows.forEach(c => { c.g.position.x = c.x + Math.sin(t * 0.3 + c.ph) * 1.5; c.g.rotation.z = Math.sin(t * 2 + c.ph) * 0.02; });
    barges.forEach(b => { const x = -400 + (((b.x0 + b.v * t) % 800) + 800) % 800; b.g.position.set(x, lv + 0.4, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; });
    ducks.forEach(d => { const a = d.ph + d.w * t; d.g.position.set(d.cx + Math.cos(a) * d.r, lv + 0.12, d.cz + Math.sin(a) * d.r * 0.5); d.g.rotation.y = -a - Math.sign(d.w) * Math.PI / 2; });
    ripples.forEach(r => { const ph = ((t + r.ph) % 3) / 3, z = lv > 0.2 ? r.zf : r.z; r.m.position.set(r.x, lv + 0.02, z); r.m.scale.setScalar(0.3 + ph * r.s); r.m.material.opacity = 0.55 * (1 - ph); });
    streaks.forEach(s => { s.m.visible = inS(t, 8); if (s.m.visible) s.m.position.set(-40 + (((s.x0 + 6 * t) % 80) + 80) % 80, lv + 0.04, s.z); });

    cloths.forEach((g, i) => { g.rotation.x = Math.sin(t * 3.1 + i * 0.9) * 0.35; });
    gulls.forEach(q => { const a = q.ph + t * 0.45; q.g.visible = t >= T0(17); q.g.position.set(Math.sin(a) * q.r, q.h + Math.sin(t * 1.3 + q.ph) * 0.6, HZ - 6 + Math.cos(a) * q.r); q.g.rotation.y = -a; q.wl.forEach(w => (w.rotation.x = Math.sin(t * 9 + q.ph) * 0.6 * (w.geometry.boundingBox ? 1 : 1))); });
    // Gus: gag (S14) and final perch (S18)
    let gOn = false;
    if (inS(t, 14)) {
      gOn = true; gus.scale.setScalar(GS); gus.position.copy(gusAt(t));
      const turn = prog(t, T0(14) + 2.2, 0.5);
      gus.rotation.set(0, lerp(Math.PI / 2, Math.PI * 0.92, turn) + Math.sin(t * 2.2) * 0.1 * (1 - turn), 0);
      const tHi = T0(14) + 3.0; gus.userData.flap(t, t > tHi && t < tHi + 0.6);
    } else if (t >= T0(18)) {
      gOn = true; gus.scale.setScalar(GF);
      const k = prog(t, T0(18), 0.8, ease.out);
      gus.position.set(POST_TOP.x + lerp(-2.0, 0, k), POST_TOP.y + lerp(1.8, 0, k), POST_TOP.z + lerp(-1.2, 0, k));
      gus.rotation.set(0, gusYawEnd + Math.sin(t * 1.8) * 0.12, 0); gus.userData.flap(t, k < 0.97);
      if (k >= 0.97) gus.position.y += Math.abs(Math.sin(t * 4)) * 0.012;
    }
    gus.visible = gOn;
  });

  // final camera geometry (S18): Gus front three-quarter on the post top, camera pushing in
  const finA = u => lerp(-2.0, -3.05, u), finD = u => lerp(5.6, 3.9, u);
  const gusYawEnd = (() => { const ph = finA(0.6) + 0.75; return Math.atan2(-Math.cos(ph), Math.sin(ph)); })();

  // ---------------- overlays (screen space, after the camera moves) ----------------
    const post = (t, cam) => {
    bubbleAt(B.phew, t, T0(4) + 1.4, T0(5), climber.position.clone().add(V3(0, 2.1, 0)), cam, 0.065);
    bubbleAt(L.warn, t, T0(8) + 1.2, T0(9), V3(H_X(), 12, HZ), cam, 0.1);
    shownL(L.hollow, t, T0(5) + 0.6, T0(6), 0, 0.72, 0.06, cam);
    shownL(L.rise, t, wt(/five/i, 7, 3), T0(8), 0, 0.72, 0.07, cam);
    shownL(L.posts, t, wt(/posts/i, 9, 2.5), T0(10), 0, 0.72, 0.06, cam);
    shownL(L.util, t, wt(/water/i, 10, 1), T0(10) + 2.6, 0, 0.72, 0.055, cam);
    if (inS(t, 10)) bubbleAt(L.warn, t, T0(10) + 2.65, T0(11), V3(-3.2, 2.6, UZ), cam, 0.1);
    shownL(L.flex, t, wt(/flexible/i, 11, 0.8), T0(12), 0, 0.72, 0.06, cam);
    shownL(L.tons, t, wt(/^70|seventy/i, 12, 2.5), T0(13), 0, 0.72, 0.07, cam);
    shownL(L.timber, t, wt(/timber/i, 13, 1.5), T0(14), 0, 0.72, 0.06, cam);
    if (inS(t, 14)) {
      const g = gus.position.clone().add(V3(0, 1.2, 0));
      bubbleAt(B.hi, t, T0(14) + 2.6, T1(14) + 0.1, g, cam, 0.065);
      bubbleAt(B.morning, t, T0(14) + 3.6, T0(15), hero.g.localToWorld(hero.L.win.clone().add(V3(0, 1.0, 0))), cam, 0.06);
    } else { B.hi.visible = false; B.morning.visible = false; }
    shownL(L.floatL, t, wt(/fourteen|14/i, 15, 1), T0(16), 0, 0.74, 0.06, cam);
    shownL(L.amphL, t, wt(/thirty|32/i, 15, 3.5), T0(16), 0, -0.72, 0.06, cam);
    shownL(L.jan, t, wt(/january/i, 16, 1), T0(17), 0, 0.72, 0.065, cam);
    shownL(L.title, t, T0(17) + 0.4, T0(18), 0, 0.74, 0.1, cam);
    shownL(L.sub, t, T0(17) + 0.9, T0(18), 0, 0.5, 0.055, cam);
    if (t >= T0(18) + 0.8) {
      const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.2, 0));
      const [hx, hy] = toScreen(hd, cam);
      screenPlace(B.next, cam, clamp(hx + 0.15, -0.8, 0.5), Math.min(hy - 0.02, -0.32), 0.07, pk(t, T0(18) + 0.8));
    } else B.next.visible = false;
    if (DEBUG && t >= T0(18)) {
      gus.updateMatrixWorld(true);
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9; const pv = V3();
      gus.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { pv.fromBufferAttribute(a, i); o.localToWorld(pv); pv.project(cam); x0 = Math.min(x0, pv.x); x1 = Math.max(x1, pv.x); y0 = Math.min(y0, pv.y); y1 = Math.max(y1, pv.y); } });
      const bc = gus.localToWorld(V3(0, 0.6, 0)).project(cam), hd = gus.localToWorld(V3(0.68, 1.47, 0)).project(cam);
      console.error(`GUS t=${t.toFixed(2)} width=${((x1 - x0) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTopY=${((1 - hd.y) / 2 * 100).toFixed(1)}%`);
    }
  };
  const H_X = () => hero.g.position.x;

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0, drift: 0 }), post);
  const K = u => ease.cruise(u);
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0) => (t, u) => { const k = K(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(a) * r, cy + lerp(h0, h1, k), cz + Math.cos(a) * r], look: [cx, cy + ly, cz] }; };
  const lin = (p0, p1, l0, l1) => (t, u) => { const k = K(u); return { pos: p0.map((v, i) => lerp(v, p1[i], k)), look: l0.map((v, i) => lerp(v, l1[i], k)) }; };
  // S0 hook: fast low skim through the bank reeds, swinging toward the empty plot
  dir.follow(0, (t, u) => {
    const x = lerp(-78, -14, u), z = -23.6 + Math.sin(t * 1.7) * 0.5, y = lerp(1.5, 2.4, ease.in(u)) + Math.sin(t * 3) * 0.12;
    const yaw = lerp(0.1, 0.95, ease.inOut(clamp((u - 0.55) / 0.45)));
    return { pos: [x, y, z], look: [x + Math.cos(yaw) * 10, y - 0.6, z + Math.sin(yaw) * 10] };
  });
  dir.follow(T0(1), orbitF(1, 1.5, HZ, 27, 19, 7, 4.5, 2.65, 3.45, 1));
  dir.follow(T0(2), lin([-9, 3.2, -7], [5, 4.0, -4.5], [-2, 1.6, HZ], [1, 2.4, HZ]));
  dir.follow(T0(3), orbitF(1, 3, HZ, 24, 17, 0.5, 3.5, 3.6, 2.85, 2.5));
  dir.follow(T0(4), (t, u) => { const c = climber.position; return { pos: [c.x + lerp(7.5, 6, u), c.y + lerp(0.8, 1.8, u), c.z - lerp(3.5, 1.5, u)], look: [c.x, c.y + 1.2, c.z + 1.5] }; });
  dir.follow(T0(5), orbitF(HX, 1.5, HZ, 19, 13.5, 10, 6.5, 2.45, 3.3, 0.6));
  dir.follow(T0(6), lin([-44, 2.3, -6], [-9, 2.6, -6.5], [-34, 2.4, 6], [1, 3.0, 6]));
  dir.follow(T0(7), (t, u) => { const k = K(u), a = lerp(3.95, 2.85, k), r = lerp(21, 15, k), y = Math.max(lv + 2.4, 3.0); return { pos: [HX + Math.sin(a) * r, y, HZ + Math.cos(a) * r], look: [HX, hero.g.position.y + 2.2, HZ] }; });
  dir.follow(T0(8), (t, u) => { const k = K(u), c = H_X(), a = lerp(3.65, 2.7, k), r = lerp(17, 13, k); return { pos: [c + Math.sin(a) * r, lerp(8.5, 6.5, k), HZ + Math.cos(a) * r], look: [c + 1, 4.8, HZ] }; });
  dir.follow(T0(9), (t, u) => { const k = K(u), y = hero.g.position.y, a = lerp(3.75, 2.55, k), r = lerp(8.5, 6.0, k); return { pos: [Math.sin(a) * r, y + lerp(3.4, 2.8, k), HZ - PZ + Math.cos(a) * r], look: [0, y + 1.8, HZ - PZ + 0.8] }; });
  dir.follow(T0(10), (t, u) => { const k = K(u), y = hero.g.position.y, a = lerp(-1.25, 1.45, k), r = u < 0.5 ? lerp(7.6, 5.8, u * 2) : lerp(5.8, 10.5, ease.inOut((u - 0.5) * 2)); return { pos: [-3.2 + Math.sin(a) * r, Math.max(2.6 + y * 0.5, lv + 3.2), UZ - 0.4 + Math.cos(a) * r], look: [-3.2, 0.6 + y * 0.6, UZ - 0.5] }; });
  dir.follow(T0(12), (t, u) => { const k = K(u), a = lerp(2.2, 3.5, k), r = lerp(21, 13, k), hy = hero.L.hull.position.y; return { pos: [-3.2 + Math.sin(a) * r, lerp(10, 6, k) + hy * 0.3, HZ + Math.cos(a) * r], look: [-3.2, 1.5 + hy * 0.6, HZ] }; });
  dir.follow(T0(14), (t, u) => { const k = K(u), c = V3(-0.5, POST_H + 0.6, HZ - PZ + 0.2), a = lerp(2.3, 3.0, k), r = lerp(5.2, 3.9, k); return { pos: [c.x + Math.sin(a) * r, c.y + lerp(0.9, 0.5, k), c.z + Math.cos(a) * r], look: c.toArray() }; });
  dir.follow(T0(15), lin([-58, 4.5, -62], [-14, 5.0, -60], [-36, 1.5, -38], [8, 2.5, -30]));
  dir.follow(T0(16), orbitF(0, 0, 14, 72, 52, 40, 26, 2.55, 3.4, 0));
  dir.follow(T0(17), orbitF(0, 4, 12, 36, 25, 10, 5.5, 3.55, 2.95, 1));
  // S18 final: Gus front three-quarter on the post top, camera pushing in, Gus low in frame
  dir.follow(T0(18), (t, u) => {
    const g = POST_TOP.clone(); g.y += 0.75 * GF;
    const a = finA(u), d = finD(u);
    const pos = g.clone().add(V3(Math.sin(a) * d, 0.3 * d, Math.cos(a) * d));
    pos.add(V3(Math.sin(t * 2.3) * 0.16, Math.sin(t * 3.1) * 0.08, Math.cos(t * 1.9) * 0.16));
    const v = g.clone().sub(pos), Lh = Math.hypot(v.x, v.z);
    const pitch = Math.atan2(v.y, Lh) + Math.atan(0.46 * Math.tan(THREE.MathUtils.degToRad(25)));
    const look = pos.clone().add(V3(v.x / Lh * Math.cos(pitch), Math.sin(pitch), v.z / Lh * Math.cos(pitch)).multiplyScalar(10));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  dir.punch([0.15, wt(/fish/i, 2, 2.5), wt(/twist/i, 5, 0.5), wt(/five/i, 7, 3), wt(/fix/i, 9, 0.5), T0(10) + 2.4, wt(/^70|seventy/i, 12, 2.5), T0(14) + 3.0, wt(/fourteen|14/i, 15, 1), wt(/thirty|32/i, 15, 3.5), wt(/january/i, 16, 1), T0(17) + 0.4].map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(4) + 1.4, T0(5) + 0.6, wt(/five/i, 7, 3), T0(8) + 1.2, wt(/posts/i, 9, 2.5), wt(/water/i, 10, 1), T0(10) + 2.4, wt(/flexible/i, 11, 0.8), wt(/^70|seventy/i, 12, 2.5), wt(/timber/i, 13, 1.5), T0(14) + 2.6, T0(14) + 3.6, wt(/fourteen|14/i, 15, 1), wt(/thirty|32/i, 15, 3.5), wt(/january/i, 16, 1), T0(17) + 0.4, T0(18) + 0.8].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(5) + 1.1, type: 'thud' }, { t: T0(12) + 2.7, type: 'thud' }, { t: T0(5) + 0.2, type: 'ding' }, { t: T0(16) + 4.0, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
