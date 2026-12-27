// Eastgate Centre (Harare): scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout: the building's two long blocks run along x at the origin. Main street in front (+z, centre z = 38),
// back street behind (-z), side streets at x = +-52. The termite mound sits far away at x = 1100.
import { withFollow, screenPlace, toScreen, flow, skyTex, truck } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences, N = S.length;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const inS = (t, i) => t >= T0(i) && (i + 1 >= N || t < T0(i + 1));
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wt = (re, i, d = 0.2) => { const w = W.find(w => w.s >= T0(i) - 0.1 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + d; };
  const wrap = (v, a, b) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));

  // ---------------- ground, roads ----------------
  kit.plane(scene, [3000, 3000], 0xd6c49c, [0, -0.05, 0]);
  const asphalt = 0x4c4f55, walk = 0xe6ddcc;
  const roadsZ = [-38, 38, -130, 130, -225, 225], roadsX = [-52, 52, -150, 150, -250, 250];
  for (const z of roadsZ) { kit.plane(scene, [700, 18], asphalt, [0, 0.01, z]); kit.plane(scene, [700, 8], walk, [0, 0.02, z + Math.sign(z) * 13]); kit.plane(scene, [700, 8], walk, [0, 0.02, z - Math.sign(z) * 13]); }
  for (const x of roadsX) kit.plane(scene, [12, 620], asphalt, [x, 0.015, 0]);
  kit.plane(scene, [92, 42], 0xe2d8c5, [0, 0.025, 0]);                                   // the site / plaza
  for (const z of [-38, 38]) for (let x = -340; x < 340; x += 9) kit.box(scene, [4, 0.03, 0.3], 0xf4f1ea, [x, 0.02, z], { castShadow: false });
  for (const z of [29, 47, -29, -47]) kit.box(scene, [700, 0.25, 0.4], 0xbfb6a6, [0, 0, z]);   // kerbs

  // ---------------- city filler ----------------
  const rC = rng(31), cityCols = [0xe9dcc6, 0xd7c9b0, 0xf0e8da, 0xc9bfae, 0xdcd3c3, 0xe4cfb2, 0xbfc7cc];
  const city = new THREE.Group(); scene.add(city);
  for (let x = -330; x < 330; x += 14) for (let z = -300; z < 300; z += 14) {
    const cx = x + 7, cz = z + 7;
    if (Math.abs(cx) < 64 && Math.abs(cz) < 32) continue;
    if (roadsZ.some(r => Math.abs(cz - r) < 19) || roadsX.some(r => Math.abs(cx - r) < 13)) continue;
    if (rC() > 0.86) continue;
    const w = 9 + rC() * 4, d = 9 + rC() * 4, far = Math.hypot(cx, cz) > 110;
    const h = rC() < 0.06 && far ? 38 + rC() * 20 : 6 + Math.pow(rC(), 2) * 26;
    const col = cityCols[(rC() * cityCols.length) | 0];
    kit.box(city, [w, h, d], col, [cx, 0, cz]);
    for (let y = 3; y < h - 1; y += 3.4) kit.box(city, [w + 0.12, 1.1, d + 0.12], 0x5d6f80, [cx, y, cz], { roughness: 0.4 });   // window bands
    if (rC() < 0.5) kit.box(city, [2.2, 1.6, 2.2], 0x9aa3ab, [cx + (rC() - 0.5) * 4, h, cz + (rC() - 0.5) * 4]);
  }

  // jacarandas, streetlights
  const jac = kit.mat(0x9a72cf), rT = rng(8), lamps = [];
  const lampMat = kit.mat(0xfff1c4, { unique: true, emissive: 0xffd27a, emissiveIntensity: 0 });
  const jacaranda = (x, z, s) => { const tr = kit.tree(scene, [x, 0, z], s); tr.children[1].material = jac; return tr; };
  for (let x = -330; x < 330; x += 12) {
    for (const z of [48.6, -48.6]) jacaranda(x + rT() * 3, z, 1.4 + rT() * 0.5);
    if (Math.abs(x) > 52) for (const z of [27.4, -27.4]) jacaranda(x + rT() * 3, z, 1.4 + rT() * 0.5);
  }
  for (let x = -324; x < 330; x += 24) for (const z of [28.4, 47.6, -28.4, -47.6]) {
    if (Math.abs(x) < 50 && Math.abs(z) < 30) continue;
    kit.box(scene, [0.22, 6, 0.22], 0x50565c, [x, 0, z]);
    lamps.push(kit.box(scene, [1.4, 0.3, 0.6], 0, [x, 6, z - Math.sign(z) * 0.5], { material: lampMat }));
  }
  // bollards along the site front (Gus perches on one at the end)
  for (let x = -42; x <= 42; x += 6) { kit.box(scene, [0.5, 1.0, 0.5], 0x8e959c, [x, 0, 28.6]); kit.box(scene, [0.62, 0.08, 0.62], 0x6b7278, [x, 1.0, 28.6]); }

  // ---------------- traffic + people ----------------
  const cars = [], rV = rng(5), carCols = style.PALETTE.cars;
  const lanes = [{ z: 35, v: -1 }, { z: 41, v: 1 }, { z: -35, v: 1 }, { z: -41, v: -1 }];
  lanes.forEach((ln, li) => { for (let n = 0; n < 18; n++) cars.push({ c: kit.car(scene, [0, 0, ln.z], carCols[(n + li * 3) % carCols.length], ln.v > 0 ? 0 : Math.PI), ax: 'x', ln, x0: n * 37.8 + rV() * 12, sp: 10 + rV() * 4 }); });
  const sideLanes = [{ x: 49, v: 1 }, { x: 55, v: -1 }, { x: -49, v: -1 }, { x: -55, v: 1 }];
  sideLanes.forEach((ln, li) => { for (let n = 0; n < 12; n++) cars.push({ c: kit.car(scene, [ln.x, 0, 0], carCols[(n * 2 + li) % carCols.length], ln.v > 0 ? -Math.PI / 2 : Math.PI / 2), ax: 'z', ln, x0: n * 52 + rV() * 15, sp: 9 + rV() * 3 }); });
  for (let x = -330; x < 330; x += 6.5) {
    if (rV() < 0.3) continue;
    if (Math.abs(x) > 64) kit.car(scene, [x, 0, 30.6], carCols[(rV() * 7) | 0], Math.PI);
    kit.car(scene, [x, 0, 45.4], carCols[(rV() * 7) | 0], 0);
    if (rV() < 0.6 && Math.abs(x) > 64) kit.car(scene, [x, 0, -30.6], carCols[(rV() * 7) | 0], 0);
  }
  const walkers = [], rW = rng(12), bgWalk = [];
  for (let n = 0; n < 46; n++) bgWalk.push({ p: kit.person(scene, [0, 0, 21.9 + (n % 7) * 0.8 + rW() * 0.3]), x0: rW() * 42, v: (n % 2 ? 1 : -1) * (1.6 + rW() * 1.2), ph: rW() * 6 });
  for (const z of [22.4, 23.9, 25.4, 26.6, 49.6, 51, 52.5, 53.8, -22.4, -24, -25.5, -50, -52]) for (let n = 0; n < 22; n++)
    walkers.push({ p: kit.person(scene, [0, 0, z + (rW() - 0.5) * 0.5]), x0: rW() * 660, v: (rW() < 0.5 ? -1 : 1) * (1.1 + rW() * 0.8), ph: rW() * 6 });

  // ---------------- the naive glass box + cooling machines ----------------
  const L = 84, DB = 13, SH = 4.2, FH = 3.3, HB = SH + 7 * FH;
  const glassBox = new THREE.Group(); scene.add(glassBox);
  const glassM = kit.mat(0x8fbcdb, { unique: true, roughness: 0.12, metalness: 0.35, emissive: 0xff4a10, emissiveIntensity: 0 });
  kit.box(glassBox, [L, HB, 26], 0, [0, 0, 0], { material: glassM });
  const mull = kit.mat(0xe8edf0);
  for (let x = -L / 2; x <= L / 2 + 0.01; x += 4.2) for (const z of [13.05, -13.05]) kit.box(glassBox, [0.25, HB, 0.15], 0, [x, 0, z], { material: mull });
  for (let y = 0; y <= HB + 0.01; y += FH) for (const z of [13.05, -13.05]) kit.box(glassBox, [L, 0.22, 0.15], 0, [0, y, z], { material: mull });
  for (let z = -13; z <= 13.01; z += 4.33) for (const x of [42.05, -42.05]) kit.box(glassBox, [0.15, HB, 0.25], 0, [x, 0, z], { material: mull });
  const acUnit = (parent) => {
    const g = new THREE.Group(); parent.add(g);
    kit.box(g, [5, 2.2, 3.6], 0xdfe3e6, [0, 0, 0]);
    kit.box(g, [5.05, 0.9, 3.65], 0x9aa3ab, [0, 0.4, 0]);
    const blades = [];
    for (const dx of [-1.2, 1.2]) {
      const h = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.3, 16), kit.mat(0x4a5056)); h.position.set(dx, 2.3, 0); g.add(h);
      const b = new THREE.Group(); b.position.set(dx, 2.5, 0); g.add(b);
      kit.box(b, [2.0, 0.08, 0.35], 0xf2f2f2, [0, 0, 0], { center: true }); kit.box(b, [0.35, 0.08, 2.0], 0xf2f2f2, [0, 0, 0], { center: true });
      blades.push(b);
    }
    return { g, blades };
  };
  const acs = [];
  for (let k = 0; k < 10; k++) { const a = acUnit(glassBox); a.g.position.set(-30 + (k % 5) * 15, HB, (k < 5 ? -1 : 1) * 5.5); acs.push(a); }
  const shimmer = [];
  const shimM = new THREE.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
  for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 6), shimM); m.position.set(-36 + k * 5.5, HB + 4, (k % 2 ? 1 : -1) * 9); glassBox.add(m); shimmer.push(m); }

  // ---------------- the heavy blocks ----------------
  const awnCols = [0xe0533a, 0x3d7fc4, 0xf2b632, 0x4f9a6b, 0x9b5bb0, 0xe27d3a];
  const makeBlock = (isA) => {
    const g = new THREE.Group(); scene.add(g);
    const shellMats = [];
    const um = (c, o = {}) => { const m = kit.mat(c, { unique: true, ...o }); shellMats.push(m); return m; };
    const M = { glass: um(0x485a6b, { roughness: 0.35, emissive: 0xffc46a, emissiveIntensity: 0 }), conc: um(0xd6cdbd), brick: um(0xa9583b), base: um(0x9fb2c0, { roughness: 0.3, emissive: 0xffc46a, emissiveIntensity: 0 }), green: um(0x6fa04f), awn: [] };
    const shell = new THREE.Group(); g.add(shell);
    kit.box(shell, [L - 1, HB - SH, DB - 1], 0, [0, SH, 0], { material: M.glass });
    kit.box(shell, [L - 0.6, SH, DB - 0.6], 0, [0, 0, 0], { material: M.base });
    for (let f = 0; f <= 7; f++) kit.box(shell, [L + 0.8, f === 7 ? 1.1 : 0.7, DB + 1.4], 0, [0, SH + f * FH - 0.35, 0], { material: M.conc });
    for (let k = 0; k < 20; k++) kit.box(shell, [1.0, HB - SH, DB + 1.0], 0, [-39.9 + 4.2 * k, SH, 0], { material: M.brick });
    for (const x of [-41.6, 41.6]) kit.box(shell, [0.9, HB + 0.4, DB + 0.4], 0, [x, 0, 0], { material: M.brick });
    for (let k = 0; k <= 14; k++) for (const z of [6.4, -6.4]) kit.box(shell, [0.7, SH, 0.7], 0, [-42 + 6 * k, 0, z], { material: M.conc });
    for (let k = 0; k < 14; k++) for (const s of [1, -1]) {
      const m = um(awnCols[(k + (s > 0 ? 0 : 3) + (isA ? 0 : 1)) % awnCols.length]);
      const a = kit.box(shell, [5.2, 0.14, 1.8], 0, [-39 + 6 * k, 3.3, 7.1 * s], { material: m, center: true }); a.rotation.x = 0.3 * s;
    }
    for (const f of [2, 4, 6]) for (let k = 0; k < 20; k += 3) for (const s of [1, -1]) kit.box(shell, [2.6, 0.7, 0.6], 0, [-37.8 + 4.2 * k, SH + f * FH + 0.35, 7.3 * s], { material: M.green });
    // chimneys (grown in S11): 2 rows of 12 per block
    const chims = [];
    const chimM = um(0xb0603f);
    for (const s of [1, -1]) for (let k = 0; k < 12; k++) {
      const c = new THREE.Group(); c.position.set(-38.5 + 7 * k, HB + 0.4, 3.2 * s); g.add(c);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.1, 6.2, 14), chimM); body.position.y = 3.1; body.castShadow = true; c.add(body);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.45, 14), M.conc); ring.position.y = 5.5; c.add(ring);
      for (const [px, pz] of [[0.8, 0.8], [-0.8, 0.8], [0.8, -0.8], [-0.8, -0.8]]) kit.box(c, [0.18, 0.5, 0.18], 0, [px, 6.2, pz], { material: M.conc });
      kit.box(c, [2.6, 0.3, 2.6], 0, [0, 6.7, 0], { material: M.conc });
      c.userData = { k, s, x: -38.5 + 7 * k, z: 3.2 * s };
      chims.push(c);
    }
    if (!isA) g.rotation.y = Math.PI;
    return { g, shellMats, M, chims };
  };
  const A = makeBlock(true), B = makeBlock(false);
  const CHIM_TOP = HB + 0.4 + 6.85;

  // interior of block A (seen in x-ray beats)
  const interior = new THREE.Group(); A.g.add(interior);
  const massMat = kit.mat(0xcfc8bc, { unique: true, emissive: 0x000000 });
  for (let f = 0; f <= 7; f++) {
    const y = SH + f * FH;
    kit.box(interior, [82, 0.22, 11.6], 0, [0, y - 0.32, 0], { material: massMat });
    kit.box(interior, [82, 0.22, 11.6], 0, [0, y + 0.3, 0], { material: massMat });
    for (let x = -40; x <= 40; x += 5) kit.box(interior, [0.35, 0.4, 11.6], 0, [x, y - 0.12, 0], { material: massMat });
  }
  for (const x of [-40.6, 40.6]) kit.box(interior, [0.6, HB - SH, 11.6], 0, [x, SH, 0], { material: massMat });
  const workers = [], rI = rng(77);
  for (let f = 0; f < 7; f++) for (let k = 0; k < 6; k++) {
    const x = -34 + 13.6 * k + (rI() - 0.5) * 5, z = (rI() < 0.5 ? -1 : 1) * (1.5 + rI() * 3), y = SH + f * FH + 0.41;
    kit.box(interior, [1.6, 0.75, 0.8], 0xb08a5a, [x, y, z]);
    workers.push({ p: kit.person(interior, [x, y, z + 0.9], 0.85), y, ph: rI() * 6 });
  }
  const fans = [];
  for (let k = 0; k < 6; k++) {
    const x = -35 + 14 * k;
    kit.box(interior, [3.2, 3.2, 0.8], 0x5d656d, [x, 0.6, -5.6]);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.16, 6, 20), kit.mat(0x2c3136)); ring.position.set(x, 2.2, -5.1); interior.add(ring);
    const b = new THREE.Group(); b.position.set(x, 2.2, -5.0); interior.add(b);
    for (let q = 0; q < 4; q++) { const bl = kit.box(b, [0.34, 2.1, 0.07], 0xe9edf0, [0, 0, 0], { center: true }); bl.rotation.z = q * Math.PI / 4 * 2 + 0.3; }
    fans.push(b);
    kit.box(interior, [0.9, HB - SH - 1, 0.9], 0x8a9298, [x, SH - 1, -5.2]);
  }
  // air streams in block A (local coordinates)
  const coolPaths = [];
  for (let k = 0; k < 6; k++) for (let f = 0; f < 7; f++) { const x = -35 + 14 * k, y = SH + f * FH - 0.01; coolPaths.push([V3(x, 2.2, -12), V3(x, 2.2, -5.2), V3(x, y + 0.9, -5.2), V3(x + 1.5, y + 0.9, 5.4), V3(x + 1.5, y + 2.2, 5.6)]); }
  const coolFlow = flow(A.g, coolPaths, { per: 5, r: 0.5, color: 0xeefaff, speed: 0.3 }); coolFlow.renderOrder = 3;
  const warmPaths = [];
  for (const c of A.chims) for (const f of [1, 3, 5]) { const { x, z } = c.userData, y = SH + f * FH; warmPaths.push([V3(x + 2.2, y + 1.2, z * 1.5), V3(x, y + 2.6, z), V3(x, HB + 0.4, z), V3(x, CHIM_TOP, z), V3(x + 1.6, CHIM_TOP + 6, z)]); }
  const warmFlow = flow(A.g, warmPaths, { per: 4, r: 0.34, color: 0xff6a2a, speed: 0.28 }); warmFlow.renderOrder = 3;
  const puffPathsB = B.chims.map(c => [V3(c.userData.x, HB + 2, c.userData.z), V3(c.userData.x, CHIM_TOP, c.userData.z), V3(c.userData.x - 1.6, CHIM_TOP + 6, c.userData.z)]);
  const puffB = flow(B.g, puffPathsB, { per: 4, r: 0.3, color: 0xff6a2a, speed: 0.4 });
  const sunPaths = [];
  for (let k = 0; k < 16; k++) for (const f of [1, 3, 5]) { const x = -37 + k * 4.9; sunPaths.push([V3(x + 8, SH + f * FH + 14, 26), V3(x + 2, SH + f * FH + 3, 9), V3(x, SH + f * FH + 0.1, 3)]); }
  const sunFlow = flow(A.g, sunPaths, { per: 3, r: 0.32, color: 0xff4a1e, speed: 0.5 }); sunFlow.renderOrder = 3;
  const nightPaths = [];
  for (let k = 0; k < 14; k++) { const x = -39 + k * 6; nightPaths.push([V3(x + 10, 26, 80), V3(x + 4, 9, 40), V3(x, 2.4, 20), V3(x, 2.2, 13.2)]); }
  const nightFlow = flow(scene, nightPaths, { per: 8, r: 0.38, color: 0x7cc8ff, speed: 0.3 });

  // atrium: glass roof, bridges, kiosks, shoppers (appear after the split)
  const atrium = new THREE.Group(); scene.add(atrium);
  const aGlass = new THREE.MeshStandardMaterial({ color: 0xbfe0f0, transparent: true, opacity: 0.38, roughness: 0.1, metalness: 0.2, depthWrite: false });
  const roof = new THREE.Group(); atrium.add(roof);
  for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(L, 0.12, 8.6), aGlass); p.position.set(0, HB + 0.4, 4 * s); p.rotation.x = -0.3 * s; roof.add(p); }
  for (let x = -42; x <= 42.01; x += 4.2) for (const s of [1, -1]) { const r = kit.box(roof, [0.22, 0.25, 8.8], 0xeef2f4, [x, HB + 0.4, 4 * s], { center: true }); r.rotation.x = -0.3 * s; }
  kit.box(roof, [L, 0.3, 0.4], 0xeef2f4, [0, HB + 1.6, 0], { center: true });
  const bridges = [];
  for (const [x, f] of [[-24, 2], [0, 4], [24, 6], [-12, 5], [14, 3]]) bridges.push(kit.box(atrium, [3, 0.5, 16.2], 0xd6cdbd, [x, SH + f * FH - 0.5, 0]));
  const rA = rng(19);
  for (let k = 0; k < 5; k++) { const x = -32 + k * 16; kit.box(atrium, [3.2, 2.4, 2.4], 0xf1ebdf, [x, 0, 0]); kit.box(atrium, [3.8, 0.3, 3], awnCols[k], [x, 2.4, 0]); }
  for (let k = 0; k < 4; k++) { const x = -24 + k * 16; kit.box(atrium, [2.2, 0.7, 2.2], 0x9a8a72, [x, 0, 0]); kit.tree(atrium, [x, 0.7, 0], 1.1); }
  const shoppers = [];
  for (let n = 0; n < 60; n++) shoppers.push({ p: kit.person(atrium, [0, 0, (rA() < 0.5 ? -1 : 1) * (2.2 + rA() * 3.4)]), x0: rA() * 84, v: (rA() < 0.5 ? -1 : 1) * (0.9 + rA() * 0.7), ph: rA() * 6 });

  // ---------------- termite country (far east) ----------------
  const MX = 1100, mound = new THREE.Group(); mound.position.set(MX, 0, 0); scene.add(mound);
  kit.plane(scene, [520, 520], 0xd8bf78, [MX, 0.03, 0]);
  const rG = rng(41);
  const tuftM = kit.mat(0xb7a24f), tuftM2 = kit.mat(0x9aa550);
  for (let n = 0; n < 1100; n++) {
    let x, z;
    if (n < 500) { const a = rG() * 6.283, r = 4.5 + Math.pow(rG(), 0.7) * 70; x = MX + Math.cos(a) * r; z = Math.sin(a) * r; }
    else { x = MX - 75 + rG() * 66; z = 3 + rG() * 18; if (Math.abs(z - (15 - (x - MX + 62) / 52 * 8.5)) < 0.9) continue; }
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.3 + rG() * 0.3, 0.8 + rG() * 1.0, 5), rG() < 0.5 ? tuftM : tuftM2);
    c.position.set(x, 0.4, z); c.castShadow = true; scene.add(c);
  }
  const acacia = (x, z, s) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
    kit.box(g, [0.35, 3.6, 0.35], 0x6d5236, [0, 0, 0]);
    const cr = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.4, 0.9, 9), kit.mat(0x7c9a45)); cr.position.y = 4.0; cr.castShadow = true; g.add(cr);
  };
  for (let n = 0; n < 26; n++) { const a = rG() * 6.283, r = 18 + rG() * 90; acacia(MX + Math.cos(a) * r, Math.sin(a) * r, 1 + rG() * 0.8); }
  const clay = kit.mat(0xb8693c, { unique: true }); clay.flatShading = true;
  const mPart = (geo, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, clay); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = m.receiveShadow = true; mound.add(m); return m; };
  mPart(new THREE.ConeGeometry(3.0, 7.5, 9), 0, 3.75, 0);
  mPart(new THREE.ConeGeometry(1.3, 4.2, 7), 1.9, 2.6, 0.9);
  mPart(new THREE.ConeGeometry(1.0, 3.4, 7), -1.6, 2.2, 1.3);
  mPart(new THREE.ConeGeometry(0.9, 3.0, 7), -0.6, 2.0, -2.0);
  for (let n = 0; n < 9; n++) { const a = n * 0.7; mPart(new THREE.IcosahedronGeometry(1.2, 0), Math.cos(a) * 2.8, 0.5, Math.sin(a) * 2.8, 1.2, 0.7, 1.2); }
  const flueM = kit.mat(0xffe2a8, { unique: true, emissive: 0xffb050, emissiveIntensity: 0.4 });
  const flues = new THREE.Group(); mound.add(flues);
  const fluePaths = [[V3(0, 0.3, 0), V3(0, 4, 0), V3(0, 7.8, 0)], [V3(0, 1.2, 0), V3(1.2, 2.5, 0.6), V3(1.9, 4.8, 0.9)], [V3(0, 1, 0), V3(-1, 2.2, 0.8), V3(-1.6, 4.0, 1.3)], [V3(0, 0.8, 0), V3(-0.4, 1.8, -1.2), V3(-0.6, 3.6, -2.0)], [V3(2.6, 0.4, -1.5), V3(1, 1.2, -0.5), V3(0, 2, 0)], [V3(-2.6, 0.4, -0.6), V3(-1, 1.0, -0.2), V3(0, 1.6, 0)]];
  fluePaths.forEach(p => { for (let i = 1; i < p.length; i++) kit.rod(flues, p[i - 1].toArray(), p[i].toArray(), 0.16, 0, { material: flueM }); });
  const moundFlow = flow(mound, fluePaths, { per: 6, r: 0.13, color: 0xff8a3d, speed: 0.45 });
  const termites = [];
  for (let n = 0; n < 50; n++) { const m = kit.box(mound, [0.18, 0.1, 0.1], 0x3a2415, [0, 0.02, 0]); termites.push({ m, r: 3.6 + (n % 5) * 0.5 + rG() * 0.3, a0: rG() * 6.283, v: (n % 2 ? 1 : -1) * (0.25 + rG() * 0.2) }); }

  // ---------------- props for late beats ----------------
  const barRed = kit.box(scene, [3.2, 1, 3.2], 0xe8402f, [-15, 0, 27.6], { unique: true });
  const barGreen = kit.box(scene, [3.2, 1, 3.2], 0x5fbf6a, [-8, 0, 27.6], { unique: true });
  const coins = [];
  for (let k = 0; k < 10; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.42, 20), kit.mat(0xf2c14e, { metalness: 0.5, roughness: 0.35 })); c.position.set(5, 0.21 + k * 0.44, 27.4); c.castShadow = true; scene.add(c); coins.push(c); }
  const trk = truck(kit, scene, 0xf6f2e8);
  const trkAcs = [acUnit(trk.g), acUnit(trk.g)]; trkAcs[0].g.position.set(-2.8, 0.85, 0); trkAcs[1].g.position.set(0.6, 0.85, 0); trkAcs.forEach(a => a.g.scale.setScalar(0.6));

  // stars
  const starGeo = new THREE.BufferGeometry(), sp = [], rS = rng(3);
  for (let n = 0; n < 700; n++) { const a = rS() * 6.283, e = 0.08 + rS() * 1.3; sp.push(Math.cos(a) * Math.cos(e) * 700, Math.sin(e) * 700, Math.sin(a) * Math.cos(e) * 700); }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const starM = new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
  const stars = new THREE.Points(starGeo, starM); stars.frustumCulled = false; scene.add(stars);

  // Gus
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const GUS_END = V3(12, 1.08, 28.6);

  // ---------------- overlays ----------------
  const lab = (txt, h = 4, o = {}) => { const s = kit.label(scene, txt, [0, -999, 0], h, o); s.visible = false; return s; };
  const bub = (txt) => { const s = kit.bubble(scene, txt, [0, -999, 0], 3); s.visible = false; return s; };
  const Lb = {
    cost: lab('$$$', 4, { color: '#ffd84a' }), debate: lab('STILL DEBATED'), mass: lab('HEAVY MASS'), soak: lab('SOAKS UP HEAT', 4, { color: '#ffb08a' }),
    full: lab('WARM BY SUNSET', 4, { color: '#ffb08a' }), cool: lab('COOL NIGHT AIR', 4, { color: '#bfe6ff' }), floors: lab('HOLLOW FLOORS', 4, { color: '#bfe6ff' }),
    rise: lab('WARM AIR RISES', 4, { color: '#ffb08a' }), atrium: lab('GLASS-ROOFED ATRIUM'), acb: lab('A/C BUILDING', 4, { color: '#ffd0c8' }), tenth: lab('≈ 1/10', 4, { color: '#c8ffd0' }),
    costTenth: lab('≈ 1/10 OF BUILD COST SAVED', 4, { color: '#ffe48a' }),
    title: lab('EASTGATE CENTRE', 4), sub: lab('Harare, Zimbabwe', 4, { weight: 700 }),
  };
  const counts = []; for (let n = 4; n <= 48; n += 4) counts.push(lab(String(n), 4, { color: n === 48 ? '#ffd84a' : '#ffffff' }));
  const gusCount = []; for (let n = 1; n <= 12; n++) gusCount.push(bub(String(n)));
  const Bb = { uh: bub('Uh… 13? 31?'), one: bub('One…'), next: bub('Next?') };

  // ---------------- helpers / state ----------------
  const pk = (t, t0, d = 0.4) => prog(t, t0, d, ease.back);
  const setTr = (m, on, op) => { if (m.transparent !== on) { m.transparent = on; m.needsUpdate = true; } m.opacity = op; m.depthWrite = op > 0.6; };
  const zAt = t => lerp(6.5, 14.5, prog(t, T0(14) + 0.2, 1.4));
  const hookEnd = T0(1);
  const xray = t => {
    if (inS(t, 6)) return prog(t, T0(6) + 0.2, 0.6);
    if (inS(t, 7)) return 1;
    if (inS(t, 8)) return 1 - prog(t, T0(8), 0.5);
    if (inS(t, 9) || inS(t, 10)) return inS(t, 9) ? prog(t, T0(9), 0.5) : 1;
    if (inS(t, 11)) return 1 - prog(t, T0(11) + 1.3, 0.6);
    return 0;
  };
  const heat = t => {
    if (inS(t, 6)) return 0.75 * prog(t, T0(6) + 0.5, D(6));
    if (inS(t, 7)) return 0.75 + 0.25 * prog(t, T0(7), 2);
    if (inS(t, 8)) return 1;
    if (inS(t, 9)) return 1 - 2 * prog(t, T0(9) + 0.7, 3);
    if (inS(t, 10) || inS(t, 11)) return -1 + 0.6 * prog(t, T0(10), 4);
    return 0;
  };
  const env = t => {         // g = golden, n = night
    if (inS(t, 7)) return { g: 0.85 * prog(t, T0(7) + 0.6, 2.6), n: 0 };
    if (inS(t, 8)) { const n = prog(t, T0(8), 1.4); return { g: 0.85 * (1 - n), n }; }
    if (inS(t, 9)) return { g: 0, n: 1 };
    if (inS(t, 10)) return { g: 0, n: 1 - prog(t, T0(10), 0.7) };
    return { g: t >= T0(17) - 0.2 ? prog(t, T0(17) - 0.2, 1.4) : 0, n: 0 };
  };
  const C = c => new THREE.Color(c);
  const DAY = [C('#cfe4f6'), C('#f2f6f9')], GOLD = [C('#f3b98a'), C('#ffe2b8')], NIGHT = [C('#0b1430'), C('#2a3a62')];
  let customBg = null, customKey = '';
  const focus = V3(0, 0, 0);
  const COLD = C(0x5aa8ff), HOT = C(0xff6a2a), NEU = C(0xcfc8bc);

  // ---------------- timeline ----------------
  on(t => {
    // sky / light
    const { g, n } = env(t);
    focus.set(t >= T0(3) && t < T0(5) ? MX : 0, 0, 0);
    if (n > 0.001) {
      const top = DAY[0].clone().lerp(GOLD[0], g).lerp(NIGHT[0], n), hor = DAY[1].clone().lerp(GOLD[1], g).lerp(NIGHT[1], n);
      const key = top.getHexString() + hor.getHexString();
      if (key !== customKey) { if (customBg) customBg.dispose(); customBg = skyTex('#' + top.getHexString(), '#' + hor.getHexString()); customKey = key; }
      scene.background = customBg; scene.fog.color.copy(hor);
      sun.color.set(0xfff6e8).lerp(C(0xffb46b), g).lerp(C(0x7f9cff), n);
      hemi.intensity = (1.5 - 0.5 * g) * (1 - 0.62 * n);
      sun.intensity = 2.6 * (1 - 0.8 * n);
      stage._custom = true;
    } else {
      if (stage._custom) { setGolden(g > 0.5 ? 0 : 0.6); stage._custom = false; }
      setGolden(g); sun.intensity = 2.6;
    }
    sun.target.position.copy(focus);
    sun.position.set(focus.x + 120 + 120 * g, 200 - 140 * g, focus.z + 140);
    starM.opacity = n; stars.visible = n > 0.01;
    lampMat.emissiveIntensity = 1.6 * n;
    [A, B].forEach(b => { b.M.glass.emissiveIntensity = 0.55 * n; b.M.base.emissiveIntensity = 0.8 * n; });

    // traffic + people
    cars.forEach(c => {
      const s = wrap(c.x0 + c.ln.v * c.sp * t, -340, 340);
      if (c.ax === 'x') { c.c.position.set(s, 0, c.ln.z); c.c.visible = !(c.ln.z === 35 && t >= T0(18) - 0.05); }
      else c.c.position.set(c.ln.x, 0, wrap(c.x0 + c.ln.v * c.sp * t, -300, 300));
    });
    walkers.forEach(w => { w.p.position.x = wrap(w.x0 + w.v * t, -330, 330); w.p.visible = !(inS(t, 16) && w.p.position.z > 0 && w.p.position.z < 28 && Math.abs(w.p.position.x + 4) < 12); w.p.position.y = Math.abs(Math.sin(t * 7 + w.ph)) * 0.09; });

    // glass box: rises S1, bakes S2, sinks at S5
    const gbUp = prog(t, T0(1) + 0.1, 1.5, ease.out), gbDown = prog(t, T0(5) + 0.2, 1.2, ease.in);
    glassBox.visible = t >= T0(1) && t < T0(5) + 1.5;
    glassBox.scale.y = Math.max(0.001, gbUp * (1 - gbDown));
    const bake = inS(t, 2) ? prog(t, T0(2) + 0.4, 2.2) : (t >= T0(3) ? 1 : 0);
    glassM.emissiveIntensity = bake * (0.7 + 0.25 * Math.sin(t * 9)); glassM.color.set(0x8fbcdb).lerp(C(0xff7040), bake * 0.6);
    acs.forEach((a, k) => { const pop = pk(t, T0(1) + 1.5 + k * 0.1); a.g.scale.setScalar(Math.max(0.001, pop)); a.g.visible = pop > 0.01; a.blades.forEach((b, j) => (b.rotation.y = t * (8 + 14 * bake) + j)); a.g.position.y = HB + (bake > 0 ? Math.abs(Math.sin(t * 30 + k)) * 0.12 * bake : 0); });
    shimmer.forEach((m, k) => { const u = ((t * 0.7 + k * 0.23) % 1); m.visible = bake > 0.05; m.position.y = HB + 3 + u * 9; m.scale.set(1, 0.6 + Math.sin(t * 6 + k) * 0.3, 1); m.rotation.y = Math.sin(t * 3 + k) * 0.5; });
    shimM.opacity = 0.35 * bake;

    // heavy blocks: rise in S5, split in S14
    const rise = prog(t, T0(5) + 0.7, 2.0, ease.out), zA = zAt(t);
    [A, B].forEach((b, i) => { b.g.visible = t >= T0(5) + 0.6; b.g.scale.y = Math.max(0.001, rise); b.g.position.z = i === 0 ? zA : -zA; });
    const xr = xray(t);
    A.shellMats.forEach(m => setTr(m, xr > 0, 1 - 0.88 * xr));
    interior.visible = xr > 0.05;
    const h = heat(t);
    massMat.color.copy(NEU).lerp(h >= 0 ? HOT : COLD, Math.abs(h));
    massMat.emissive.copy(h >= 0 ? HOT : COLD).multiplyScalar(0.35 * Math.abs(h));
    workers.forEach(w => { w.p.position.y = w.y + Math.abs(Math.sin(t * 5 + w.ph)) * 0.05; });
    fans.forEach((f, k) => (f.rotation.z = t * (inS(t, 9) ? 14 : 2) + k));
    // chimneys grow in S11, count-pulse in S12
    const chimAll = [...A.chims, ...B.chims];
    chimAll.forEach((c, j) => {
      const ord = c.userData.k + (c.userData.s > 0 ? 0 : 12) + (j >= 24 ? 24 : 0);
      const gk = prog(t, T0(11) + 0.4 + (c.userData.k % 12) * 0.06 + (j >= 24 ? 0.25 : 0), 0.7, ease.back);
      let s = Math.max(0.001, gk);
      if (inS(t, 12)) { const tp = T0(12) + 0.3 + ord * 0.055; const d = t - tp; if (d > 0 && d < 0.35) s *= 1 + 0.35 * Math.sin(d / 0.35 * Math.PI); }
      c.scale.set(1, s, 1); c.visible = t >= T0(11) + 0.3;
    });
    // air streams
    sunFlow.userData.set(t, (inS(t, 6) || inS(t, 7)) ? (inS(t, 6) ? prog(t, T0(6) + 0.3, 0.5) : 1 - prog(t, T0(7) + 2.5, 1.0)) : 0);
    nightFlow.userData.set(t, inS(t, 8) ? prog(t, T0(8) + 0.6, 0.8) : 0);
    coolFlow.userData.set(t, inS(t, 9) ? prog(t, T0(9) + 0.3, 0.6) : 0);
    const warmOn = inS(t, 10) || inS(t, 11) || inS(t, 12);
    warmFlow.userData.set(t, warmOn ? prog(t, T0(10) + 0.2, 0.5) : 0, t < T0(11) + 0.6 ? 0.62 : 1);
    puffB.userData.set(t, (inS(t, 11) && t > T0(11) + 0.9) || inS(t, 12) ? 1 : 0);

    // atrium
    const split = prog(t, T0(14) + 0.2, 1.4);
    atrium.visible = t >= T0(14) + 0.9 && t < T0(15) + 0.0 || t >= T0(15);
    atrium.visible = t >= T0(14) + 0.9;
    roof.position.y = lerp(22, 0, prog(t, T0(14) + 1.4, 0.8, ease.out)); roof.visible = t >= T0(14) + 1.3;
    bridges.forEach((b, k) => { const p = pk(t, T0(14) + 1.7 + k * 0.1); b.scale.set(1, 1, Math.max(0.001, p)); b.visible = p > 0.01; });
    shoppers.forEach(s => { s.p.position.x = wrap(s.x0 + s.v * t, -40, 40); s.p.position.y = Math.abs(Math.sin(t * 7 + s.ph)) * 0.08; });

    // termites
    termites.forEach(tm => { const a = tm.a0 + tm.v * t; tm.m.position.set(Math.cos(a) * tm.r, 0.06, Math.sin(a) * tm.r); tm.m.rotation.y = -a + (tm.v > 0 ? -Math.PI / 2 : Math.PI / 2); });
    const mx = inS(t, 4) ? prog(t, T0(4) + 0.3, 0.7) : 0;
    setTr(clay, mx > 0, 1 - 0.75 * mx); flues.visible = mx > 0.05;
    moundFlow.userData.set(t, mx);

    // bars + coins + truck
    const rr = prog(t, T0(15) + 0.4, 1.4, ease.out), gg = prog(t, wt(/tenth/i, 15) - 0.2, 0.6, ease.back);
    barRed.visible = barGreen.visible = t >= T0(15) && t < T0(17);
    barRed.scale.y = Math.max(0.01, 15 * rr); barGreen.scale.y = Math.max(0.01, 1.5 * gg);
    const coinOn = t >= T0(16) && t < T0(17);
    coins.forEach((c, k) => { c.visible = coinOn && t > T0(16) + 0.15 + k * 0.06; const y0 = 0.21 + k * 0.44; c.position.set(5, y0 + 8 * (1 - prog(t, T0(16) + 0.15 + k * 0.06, 0.3, ease.in)), 27.4); c.rotation.set(0, 0, 0); });
    { const tf = wt(/tenth/i, 16) - 0.1, d = t - tf, c = coins[9]; if (coinOn && d > 0) { c.position.set(5 + d * 9, 0.21 + 9 * 0.44 + d * 9 - 6 * d * d, 27.4 + d * 7); c.rotation.set(d * 9, d * 5, 0); c.visible = d < 2.5; } }
    trk.g.visible = coinOn; trk.g.position.set(lerp(-40, 30, clamp((t - T0(16)) / D(16))), 0, 41); trk.wheels.forEach(w => (w.rotation.y = t * 10));
    trkAcs.forEach(a => a.blades.forEach(b => (b.rotation.y = t * 6)));

    // Gus: counting gag (S13), final perch (S18)
    let gp = null, flap = false, rotY = 0;
    if (inS(t, 13)) {
      const a = T0(13), zr = zAt(t) + 3.2, top = CHIM_TOP + 0.05;
      const hopT = 0.232, x0 = -38.5;
      if (t < a + 0.45) { const k = prog(t, a, 0.45, ease.out); gp = V3(lerp(-56, x0, k), top + lerp(5, 0, k), zr + lerp(6, 0, k)); flap = true; rotY = 0; }
      else if (t < a + 0.45 + 11 * hopT) { const u = (t - a - 0.45) / hopT, k = Math.floor(u), f = u - k; gp = V3(x0 + 7 * (k + ease.inOut(f)), top + Math.sin(f * Math.PI) * 1.6, zr); flap = f > 0.1 && f < 0.9; rotY = 0; }
      else if (t < a + 3.5) { gp = V3(x0 + 77, top, zr); rotY = 0.6 + Math.sin(t * 14) * 0.5; }
      else { const k = prog(t, a + 3.5, 0.45, ease.inOut); gp = V3(lerp(x0 + 77, x0, k), top + Math.sin(k * Math.PI) * 3, zr); flap = k < 0.98; rotY = k < 0.98 ? Math.PI : 0.3; }
    }
    if (t >= T0(18) - 0.01) { gp = GUS_END.clone(); flap = false; rotY = gusEndRot + Math.sin(t * 1.8) * 0.12; }
    gus.visible = !!gp;
    if (gp) { gus.position.copy(gp); gus.rotation.y = rotY; gus.scale.setScalar(t >= T0(18) - 0.01 ? GS : 1.3); gus.userData.flap(t, flap); }
    if (t >= T0(18) - 0.01) gus.children.forEach(o => { if (o.userData.side) o.rotation.x = 1.3 * o.userData.side; });
    bgWalk.forEach(w => { w.p.visible = t >= T0(17); w.p.position.x = wrap(w.x0 + w.v * t, -8, 34); w.p.position.y = Math.abs(Math.sin(t * 7 + w.ph)) * 0.09; });
  });

  // ---------------- camera ----------------
  const K = u => ease.cruise(u);
  const lin = (p0, p1, l0, l1, e = K) => (t, u) => { const k = e(u); return { pos: p0.map((v, i) => lerp(v, p1[i], k)), look: l0.map((v, i) => lerp(v, l1[i], k)) }; };
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0) => (t, u) => { const k = K(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(a) * r, cy + lerp(h0, h1, k), cz + Math.cos(a) * r], look: [cx, cy + ly, cz] }; };
  const GS = 1.0;
  let gusEndRot = 0;
  const GUS_NDC = 0.5, GUS_D0 = 7.6, GUS_D1 = 6.6;
  const finalCam = (t, u) => {
    const g = GUS_END.clone(); g.y += 0.6 * GS;
    const a = lerp(0.62, 0.12, u), d = lerp(GUS_D0, GUS_D1, u);
    const back = V3(Math.sin(a), 0, Math.cos(a));
    const pos = g.clone().addScaledVector(back, d); pos.y += 0.5 * d;
    const v = g.clone().sub(pos), Lh = Math.hypot(v.x, v.z);
    const pitch = Math.atan2(v.y, Lh) + Math.atan(GUS_NDC * Math.tan(THREE.MathUtils.degToRad(25)));
    const look = pos.clone().add(V3(v.x / Lh * Math.cos(pitch), Math.sin(pitch), v.z / Lh * Math.cos(pitch)).multiplyScalar(10));
    return { pos: pos.toArray(), look: look.toArray() };
  };
  { const b = V3(Math.sin(0.3), 0, Math.cos(0.3)); const f = b.clone().applyAxisAngle(V3(0, 1, 0), -0.75); gusEndRot = Math.atan2(-f.z, f.x); }

  // post: screen-space labels and bubbles
  const headW = () => { gus.updateMatrixWorld(); return V3(0.68, 1.2, 0).applyMatrix4(gus.matrixWorld); };
  const headTopW = () => { gus.updateMatrixWorld(); return V3(0.68, 1.5, 0).applyMatrix4(gus.matrixWorld); };
  const DEBUG = false;
  const BAND_LO = -0.18, BAND_HI = 0.18;
  let cam_ = camera;
  const bubbleAt = (b, t, t0, t1, wp, frac = 0.07, pd = 0.4) => {
    if (t < t0 || t >= t1) { b.visible = false; return; }
    let [x, y, z] = toScreen(wp, cam_);
    if (z > 1) { b.visible = false; return; }
    const hh = frac * 2;
    if (y > BAND_LO - hh && y < BAND_HI) y = BAND_HI + 0.02;
    y = clamp(y, -0.92, 0.9 - hh); x = clamp(x, -0.85, 0.5);
    screenPlace(b, cam_, x, y, frac, pk(t, t0, pd));
  };
  const top = (o, t, t0, t1, frac = 0.085, oy = 0.76) => { if (t < t0 || t >= t1) { o.visible = false; return; } screenPlace(o, cam_, 0, oy, frac, pk(t, t0)); };
  const post = (t, cam) => {
    cam_ = cam;
    top(Lb.cost, t, wt(/power/i, 2), T0(3), 0.1);
    top(Lb.debate, t, wt(/argue/i, 4), T0(5));
    top(Lb.mass, t, wt(/concrete/i, 5), T0(6));
    top(Lb.soak, t, T0(6) + 0.8, T0(7));
    top(Lb.full, t, wt(/sunset/i, 7), T0(8));
    top(Lb.cool, t, T0(8) + 1.2, T0(9));
    top(Lb.floors, t, wt(/hollow/i, 9), T0(10));
    top(Lb.rise, t, T0(10) + 1.2, T0(11) + 1.6);
    const c0 = wt(/48|forty/i, 12, 0.3);
    counts.forEach((c, k) => { const ta = T0(12) + 0.3 + (k * 4 + 3) * 0.055; const tb = k === 11 ? T0(13) : T0(12) + 0.3 + (k * 4 + 7) * 0.055; top(c, t, Math.max(ta, k === 0 ? ta : ta), tb, k === 11 ? 0.11 : 0.09); });
    top(Lb.atrium, t, T0(14) + 1.8, T0(15), 0.065);
    // bars: labels above their bar tops, out of the caption band
    if (t >= T0(15) + 0.6 && t < T0(16)) {
      const [rx, ry] = toScreen(V3(-15, barRed.scale.y + 0.6, 27.6), cam), fr = 0.08;
      screenPlace(Lb.acb, cam, clamp(rx, -0.6, 0.6), clamp(Math.max(ry + fr, BAND_HI + fr + 0.02), -0.9, 0.86), fr, pk(t, T0(15) + 0.6));
      if (t >= wt(/tenth/i, 15)) { const [gx, gy] = toScreen(V3(-8, barGreen.scale.y + 0.4, 27.6), cam); screenPlace(Lb.tenth, cam, clamp(gx, -0.6, 0.6), Math.min(gy + fr, BAND_LO - fr - 0.02), fr, pk(t, wt(/tenth/i, 15))); } else Lb.tenth.visible = false;
    } else { Lb.acb.visible = false; Lb.tenth.visible = false; }
    if (t >= T0(16) + 0.5 && t < T0(17)) top(Lb.costTenth, t, wt(/tenth/i, 16) - 0.1, T0(17), 0.06); else Lb.costTenth.visible = false;
    top(Lb.title, t, T0(17) + 0.5, T0(18), 0.085, 0.74); top(Lb.sub, t, T0(17) + 1.0, T0(18), 0.06, 0.45);
    // gag bubbles
    const a = T0(13), hopT = 0.232;
    gusCount.forEach((b, k) => { const t0 = a + 0.45 + k * hopT; bubbleAt(b, t, t0, k === 11 ? a + 3.0 : t0 + hopT, headW().add(V3(0, 0.6, 0)), 0.12, 0.1); });
    bubbleAt(Bb.uh, t, a + 3.0, a + 3.5, headW().add(V3(0, 0.6, 0)), 0.11, 0.15);
    bubbleAt(Bb.one, t, a + 3.95, T0(14), headW().add(V3(0, 0.6, 0)), 0.11, 0.15);
    if (t >= T0(18) + 0.6) {
      const [hx] = toScreen(headW(), cam), [, ty] = toScreen(headTopW(), cam);
      screenPlace(Bb.next, cam, hx + 0.16, Math.min(ty - 0.04, -0.37), 0.1, pk(t, T0(18) + 0.6));
    } else Bb.next.visible = false;
    if (DEBUG && t >= T0(18)) {
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9; gus.updateMatrixWorld(true); const v = V3(0, 0, 0);
      gus.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } });
      const bp = gus.children.find(o => o.isMesh && o.geometry.type === 'SphereGeometry' && o.scale.x > 1.2); const [, by] = toScreen(bp.getWorldPosition(V3(0, 0, 0)), cam);
      console.error(`gus t=${t.toFixed(2)} w=${((x1 - x0) * 50).toFixed(1)}% bodyC=${((1 - by) * 50).toFixed(1)}% top=${((1 - y1) * 50).toFixed(1)}% bottom=${((1 - y0) * 50).toFixed(1)}% x=${((x0 + 1) * 50).toFixed(0)}-${((x1 + 1) * 50).toFixed(0)}%`);
    }
  };

  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.12 }), post);
  // S0 hook: fast low run along the main street, past parked cars, jacarandas and oncoming traffic, ending on the empty site
  dir.follow(0, (t, u) => {
    const k = ease.cruise(u), x = lerp(300, 58, 1 - Math.pow(1 - u, 1.5)), y = lerp(1.6, 5, k * k * k), z = lerp(33, 36, k * k);
    const lk = V3(x - 24, 1.7, 32).lerp(V3(0, 9, 2), Math.pow(k, 2.2));
    return { pos: [x, y, z], look: lk.toArray() };
  });
  dir.follow(T0(1), lin([118, 9, 38], [64, 22, 40], [0, 12, 0], [-4, 16, 0]));
  dir.follow(T0(2), lin([34, 42, 34], [10, 33.5, 22], [12, 28, 0], [0, 29, 0]));
  // S3-S4 termite mound: low through the grass, then an orbit as it turns see-through
  dir.follow(T0(3), (t, u) => {
    if (t < T0(4)) { const k = K((t - T0(3)) / (T0(4) - T0(3))); return { pos: [MX - lerp(62, 10, k), lerp(0.8, 2.4, k * k), lerp(15, 6.5, k)], look: [MX, lerp(2.0, 4.0, k), 0] }; }
    const k = K((t - T0(4)) / (T0(5) - T0(4))), a = lerp(-1.4, 1.3, k), r = lerp(9.5, 7.8, k);
    return { pos: [MX + Math.sin(a) * r, lerp(4.5, 6.5, k), Math.cos(a) * r], look: [MX, 3.6, 0] };
  });
  dir.add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 112, radius2: 82, height: 46, height2: 26, a0: -0.65, a1: 0.25, lookY: 10 }, push: 0 });
  dir.follow(T0(6), lin([-46, 17, 44], [26, 12, 38], [-28, 12, 4], [40, 11, 4], ease.linear));
  dir.follow(T0(7), (t, u) => { const k = K(u), a = lerp(0.35, 1.15, k), r = lerp(52, 40, k); return { pos: [42 + Math.sin(a) * r * 0.9, lerp(9, 18, k), 6 + Math.cos(a) * r], look: [lerp(24, 34, k), 11, 4] }; });
  dir.follow(T0(8), lin([112, 24, 38], [56, 13, 36], [0, 11, 0], [-4, 8, 8]));
  dir.follow(T0(9), lin([-62, 15, 52], [2, 20, 50], [-26, 10, 2], [12, 11, 0], ease.linear));
  dir.follow(T0(10), (t, u) => { const k = K(u); return { pos: [lerp(-14, 26, k), lerp(5, 44, k), lerp(34, 42, k)], look: [lerp(-4, 6, k), lerp(17, 31, k), lerp(5, 2, k)] }; });
  dir.add({ t0: T0(12), orbit: { center: [0, HB, 0], radius: 58, radius2: 46, height: 30, height2: 20, a0: 0.7, a1: -0.55, lookY: 3 }, push: 0 });
  dir.follow(T0(13), (t, u) => {
    const a = T0(13), x0 = -38.5;
    let cx;
    if (t < a + 0.45) cx = lerp(-52, x0, prog(t, a, 0.45, ease.out));
    else if (t < a + 3.0) cx = x0 + 77 * clamp((t - a - 0.45) / 2.55);
    else if (t < a + 3.5) cx = x0 + 77 + (t - a - 3.0) * 1.5;
    else cx = lerp(x0 + 77.75, x0, prog(t, a + 3.5, 0.45, ease.inOut));
    const zr = zAt(t) + 3.2;
    return { pos: [cx - 1.5, CHIM_TOP + 2.2, zr + 8.5], look: [cx + 1.2, CHIM_TOP + 0.9, zr] };
  });
  dir.follow(T0(14), lin([92, 42, 10], [62, 15, 3], [0, 20, 0], [0, 12, 0]));
  dir.follow(T0(15), lin([-36, 7.5, 44], [-6, 6.2, 43.5], [-12, 7, 24], [-11, 5.5, 24]));
  dir.follow(T0(16), lin([-7, 5.2, 21.8], [-1, 4.6, 22.4], [6, 2.0, 32], [14, 2.6, 36]));
  dir.add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 135, radius2: 100, height: 52, height2: 30, a0: 1.05, a1: 0.4, lookY: 14 }, push: 0 });
  dir.follow(T0(18), finalCam);

  dir.punch([T0(2) + 0.1, wt(/concrete/i, 5), T0(7) + 0.1, T0(8) + 0.1, wt(/hollow/i, 9), T0(10) + 0.1, c0Time(), T0(13) + 3.0, wt(/tenth/i, 15), wt(/tenth/i, 16), T0(17) + 0.5].map(t => ({ t, amount: 6 })));
  function c0Time() { return wt(/48|forty/i, 12, 0.3); }

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 1.5, wt(/power/i, 2), wt(/argue/i, 4), wt(/concrete/i, 5), T0(6) + 0.8, T0(8) + 1.2, wt(/hollow/i, 9), T0(14) + 1.8, T0(15) + 0.6, wt(/tenth/i, 15), wt(/tenth/i, 16), T0(17) + 0.5, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let k = 0; k < 12; k++) sfx.push({ t: T0(13) + 0.45 + k * 0.232, type: 'pop' });
  sfx.push({ t: T0(11) + 0.6, type: 'thud' }, { t: T0(5) + 2.4, type: 'thud' }, { t: T0(13) + 3.0, type: 'ding' }, { t: T0(12) + 3.0, type: 'ding' }, { t: T0(14) + 2.2, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
