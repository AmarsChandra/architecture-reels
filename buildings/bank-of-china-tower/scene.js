// Bank of China Tower (Hong Kong) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: 1 unit = 1 m. Tower centred at the origin, harbour to the north (-z), the Peak to the south (+z).
// Plan: 52 m square cut on both diagonals into four triangular shafts (N, E, S, W) that stop at different heights.
import { instBoxes, shaftGeo, wedgeGeo, glassTexture, arrow, hud, avoidBand } from './lib.js';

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
  scene.fog.near = 520; scene.fog.far = 2300;

  const ASPH = 0x5c6066, WALK = 0xd8d3ca, GRANITE = 0xb9aea4;
  const pl = (parent, x0, z0, x1, z1, y, c) => kit.plane(parent, [x1 - x0, z1 - z0], c, [(x0 + x1) / 2, y, (z0 + z1) / 2]);

  // ---------------- ground, harbour, roads ----------------
  const HZ = -300;                                                      // harbour edge
  pl(scene, -1600, HZ, 1600, 900, 0, WALK);
  kit.water(scene, [3600, 900], [0, -0.6, HZ - 450]);
  pl(scene, -1600, -1300, 1600, -760, 0.2, WALK);                       // Kowloon shore
  pl(scene, -1600, -72, 1600, -56, 0.04, ASPH);                         // Queen's Road (north of the site)
  pl(scene, -38, HZ, -2, -72, 0.04, ASPH);                              // avenue to the harbour
  pl(scene, -82, -72, -64, 900, 0.04, ASPH);                            // Garden Road (west)
  pl(scene, -1600, 64, 1600, 78, 0.04, ASPH);                           // south road
  const dash = [];
  for (let x = -900; x < 900; x += 9) dash.push({ p: [x, 0.06, -64], s: [4, 0.02, 0.25] });
  for (let z = HZ; z < -72; z += 9) dash.push({ p: [-20, 0.06, z], s: [0.25, 0.02, 4] });
  instBoxes(scene, kit.mat(0xffffff), dash, false);
  // Cotton Tree Drive style flyover on the east side: deck rises toward the south
  const RAMP = { x: 72, z0: -72, z1: 90, y0: 1, y1: 14 };
  const rampY = z => lerp(RAMP.y0, RAMP.y1, clamp((z - RAMP.z0) / (RAMP.z1 - RAMP.z0)));
  const ramp = new THREE.Mesh(wedgeGeo(14, RAMP.z1 - RAMP.z0, RAMP.y0, RAMP.y1), kit.mat(0x9a9ea3));
  ramp.position.set(RAMP.x, 0, (RAMP.z0 + RAMP.z1) / 2); ramp.castShadow = ramp.receiveShadow = true; scene.add(ramp);
  for (let z = RAMP.z0 + 20; z < RAMP.z1; z += 24) kit.box(scene, [3, rampY(z), 3], 0x8a8e93, [RAMP.x, 0, z]);
  for (const s of [-1, 1]) kit.box(scene, [0.4, 1.0, RAMP.z1 - RAMP.z0], 0xe6e2da, [RAMP.x + s * 6.8, 0, (RAMP.z0 + RAMP.z1) / 2]).position.y = 1 + (RAMP.y0 + RAMP.y1) / 2;

  // ---------------- Hong Kong filler: Central, Kowloon, the Peak ----------------
  const rC = rng(1990), cA = [], cB = [], cG = [], solids = [];
  const addBld = (cx, cz, w, d, h) => {
    (rC() > 0.5 ? cA : cB).push({ p: [cx, h / 2, cz], s: [w, h, d] });
    for (let y = 4; y < h - 2; y += 4.2) cG.push({ p: [cx, y, cz], s: [w + 0.5, 1.5, d + 0.5] });
    solids.push([cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, h]);
  };
  for (let x = -760; x < 760; x += 34) for (let z = HZ + 6; z < 380; z += 34) {
    const cx = x + 17, cz = z + 17;
    if (cx > -110 && cx < 110 && cz > -95 && cz < 320) continue;          // the site, its roads and the steel lot
    if (cx > -46 && cx < 6 && cz < -60) continue;                         // avenue corridor for the hook
    if (Math.abs(cz + 64) < 22 || Math.abs(cz - 71) < 22) continue;       // keep the E-W roads clear
    if (Math.abs(cx + 73) < 22) continue;                                  // Garden Road
    if (rC() > 0.86) continue;
    const dC = Math.hypot(cx, cz + 120);
    const h = 18 + Math.pow(rC(), 1.6) * (dC < 320 ? 170 : 90) * (cz > 200 ? 0.5 : 1);
    addBld(cx, cz, 16 + rC() * 12, 16 + rC() * 12, (Math.abs(cx) < 150 && cz < -60) ? Math.min(h, 22 + (h - 18) * 0.3) : h);
  }
  for (let x = -1100; x < 1100; x += 40) for (let z = -1240; z < -780; z += 40) if (rC() < 0.7) addBld(x + 20, z + 20, 22, 22, 20 + Math.pow(rC(), 2) * 110);
  const cityGrp = new THREE.Group(); scene.add(cityGrp);
  instBoxes(cityGrp, kit.mat(0xd2cec6), cA); instBoxes(cityGrp, kit.mat(0xb9c0c8), cB); instBoxes(cityGrp, kit.mat(0x7f9fba, { roughness: 0.35 }), cG, false);
  const hillMat = kit.mat(0x7fae68, { roughness: 1 });
  const rH = rng(552);
  for (let n = 0; n < 9; n++) {                                         // the Peak behind Central
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), hillMat);
    m.scale.set(260 + rH() * 200, 200 + rH() * 190, 180 + rH() * 120); m.position.set(-900 + n * 230 + rH() * 80, -40, 560 + rH() * 160);
    m.receiveShadow = true; scene.add(m);
  }
  for (let n = 0; n < 7; n++) {                                         // Kowloon hills
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), hillMat);
    m.scale.set(300, 120 + rH() * 90, 160); m.position.set(-1000 + n * 330, -30, -1500); scene.add(m);
  }

  // ---------------- the site: podium, sloping gardens (wedges), terraces ----------------
  const A = 26;                                                         // half of the 52 m square
  const PODH = 6;
  kit.box(scene, [64, PODH, 64], GRANITE, [0, 0, 0]);
  const wedges = [];
  for (const sx of [-1, 1]) {
    const w = new THREE.Mesh(wedgeGeo(26, 120, 0.5, 13), kit.mat(0xa79a83));
    w.position.set(sx * 45, 0, -3); w.castShadow = w.receiveShadow = true; scene.add(w); wedges.push(w);
  }
  // terraces with stepped pools (built hidden, appear in S13)
  const terr = [], pools = [], falls = [], walls = [];
  const poolMat = kit.mat(0x5fb0d8, { roughness: 0.15, metalness: 0.2, emissive: 0x2a6f99, emissiveIntensity: 0.25 });
  const fallMat = kit.mat(0xf4fbff, { emissive: 0xffffff, emissiveIntensity: 0.4, transparent: true, opacity: 0.85 });
  const NS = 6;
  for (const sx of [-1, 1]) for (let k = 0; k < NS; k++) {
    const z0 = -63 + k * 20, y = 0.5 + k * 2.3;
    const g = new THREE.Group(); g.position.set(sx * 45, 0, z0 + 10); scene.add(g);
    kit.box(g, [26, y, 20], GRANITE, [0, 0, 0]);
    const pool = kit.box(g, [20, 0.3, 15], 0, [0, y, 0.5], { material: poolMat }); pool.castShadow = false;
    kit.box(g, [21, 0.6, 0.8], 0xd9d2c8, [0, y, -8]);                   // lip of the waterfall
    terr.push({ g, k, sx }); pools.push(pool);
    if (k > 0) for (let q = 0; q < 3; q++) { const f = kit.box(scene, [19, 0.8, 0.25], 0, [sx * 45, y, z0 - 0.2], { material: fallMat }); f.castShadow = false; falls.push({ m: f, y, h: 2.3, q }); }
  }
  for (const sx of [-1, 1]) {                                           // granite walls between gardens and roads
    walls.push(kit.box(scene, [1.6, 1, 124], GRANITE, [sx * 58.5, 0, -3]));
    walls.push(kit.box(scene, [26, 1, 1.6], GRANITE, [sx * 45, 0, -64]));
  }
  terr.forEach(o => (o.g.visible = false)); falls.forEach(f => (f.m.visible = false)); walls.forEach(w => (w.visible = false));
  const strollers = [];
  for (let n = 0; n < 18; n++) { const sx = n % 2 ? 1 : -1, k = n % NS; strollers.push({ p: kit.person(scene, [0, 0, 0]), sx, k, ph: n * 1.7, v: 1 + (n % 3) * 0.4 }); }
  strollers.forEach(s => (s.p.visible = false));

  // ---------------- the tower ----------------
  const O = [0, 0];
  const C4 = [[-A, -A], [A, -A], [A, A], [-A, A]];                       // NW, NE, SE, SW
  const RISE = 15;
  const SH = [                                                          // outer edge, height, outward normal
    { name: 'N', a: C4[0], b: C4[1], h: 300, n: [0, -1] },
    { name: 'E', a: C4[1], b: C4[2], h: 180, n: [1, 0] },
    { name: 'S', a: C4[2], b: C4[3], h: 128, n: [0, 1] },
    { name: 'W', a: C4[3], b: C4[0], h: 238, n: [-1, 0] },
  ];
  const ROOF = 300 + RISE;                                              // 315 m
  const towerG = new THREE.Group(); scene.add(towerG);
  const glassMat = new THREE.MeshStandardMaterial({ map: glassTexture(THREE, 7), roughness: 0.28, metalness: 0.35, side: THREE.DoubleSide, transparent: true, opacity: 1 });
  SH.forEach(s => {
    const m = new THREE.Mesh(shaftGeo(s.a, s.b, O, s.h, RISE), glassMat); m.castShadow = m.receiveShadow = true;
    const g = new THREE.Group(); g.add(m); towerG.add(g); s.g = g; s.mesh = m;
  });
  // masts on the last shaft's sloped roof
  const roofY = z => 300 + RISE * ((z + A) / A);
  const mastMat = kit.mat(0xe8ecef, { metalness: 0.3, roughness: 0.4 });
  const masts = new THREE.Group(); towerG.add(masts);
  const MTOP = 367;
  const mastXZ = [[-5, -6], [5, -6]];
  mastXZ.forEach(([x, z]) => {
    kit.rod(masts, [x, roofY(z) - 1, z], [x, MTOP, z], 0.75, 0, { material: mastMat });
    for (let y = roofY(z) + 8; y < MTOP - 4; y += 9) kit.box(masts, [1.8, 0.5, 1.8], 0xe8ecef, [x, y, z]);
  });
  kit.rod(masts, [-5, roofY(-6) + 14, -6], [5, roofY(-6) + 14, -6], 0.4, 0, { material: mastMat });
  const gusPerch = new THREE.Vector3(-5, MTOP, -6);

  // braces: giant X frames on the outer faces, horizontal ties, corner columns
  const braceMat = kit.mat(0xf2f4f6, { roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.05, unique: true });
  const colMat = kit.mat(0xf2f4f6, { roughness: 0.5, emissive: 0xe8402f, emissiveIntensity: 0, unique: true });
  const braces = [], diags = [];
  SH.forEach(s => {
    const off = 0.9, [nx, nz] = s.n;
    const a = [s.a[0] + nx * off, s.a[1] + nz * off], b = [s.b[0] + nx * off, s.b[1] + nz * off];
    const nMod = Math.max(2, Math.round(s.h / 56)), M = s.h / nMod;
    for (let k = 0; k < nMod; k++) {
      const y0 = k * M, y1 = (k + 1) * M;
      const d1 = kit.rod(towerG, [a[0], y1, a[1]], [b[0], y0, b[1]], 1.0, 0, { material: braceMat, shadow: true });
      const d2 = kit.rod(towerG, [b[0], y1, b[1]], [a[0], y0, a[1]], 1.0, 0, { material: braceMat, shadow: true });
      const hz = kit.rod(towerG, [a[0], y1, a[1]], [b[0], y1, b[1]], 0.8, 0, { material: braceMat });
      braces.push({ m: d1, y: y0, face: s.name }, { m: d2, y: y0, face: s.name }, { m: hz, y: y1, face: s.name });
      diags.push({ top: [a[0], y1, a[1]], bot: [b[0], y0, b[1]], face: s.name, k }, { top: [b[0], y1, b[1]], bot: [a[0], y0, a[1]], face: s.name, k });
    }
  });
  const colH = [300, 300, 180, 238];
  const corners = C4.map(([x, z], i) => kit.rod(towerG, [x * 1.035, 0, z * 1.035], [x * 1.035, colH[i], z * 1.035], 1.6, 0, { material: colMat, shadow: true }));
  braces.forEach(b => (b.m.visible = false)); corners.forEach(c => (c.visible = false));
  // load dots flowing down the diagonals to the corners
  const dotMat = kit.mat(0xff3b22, { emissive: 0xff3b22, emissiveIntensity: 1.2, unique: true });
  const dotGeo = new THREE.SphereGeometry(1.6, 10, 8);
  const dots = [];
  diags.forEach((d, n) => { for (let q = 0; q < 2; q++) { const m = new THREE.Mesh(dotGeo, dotMat); m.visible = false; towerG.add(m); dots.push({ m, d, ph: q * 0.5 + (n % 5) * 0.13 }); } });
  // interior column forest (x-ray, S8) — heights follow the shaft that contains each column
  const shaftAt = (x, z) => Math.abs(x) > Math.abs(z) ? (x > 0 ? SH[1] : SH[3]) : (z > 0 ? SH[2] : SH[0]);
  const innerCols = [];
  const icMat = kit.mat(0xc9533f, { unique: true });
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const x = i * 10, z = j * 10, s = shaftAt(x + 0.01, z), h = (i === 0 && j === 0) ? ROOF : s.h;
    innerCols.push(kit.box(towerG, [1.6, h, 1.6], 0, [x, 0, z], { material: icMat }));
  }
  innerCols.forEach(c => (c.visible = false));

  // atrium cutaway (S15): banking hall + 15 floors ringing a light well
  const atrium = new THREE.Group(); towerG.add(atrium);
  kit.box(atrium, [50, 0.6, 50], 0xe9e2d4, [0, PODH + 4, 0]);
  for (let f = 1; f <= 15; f++) {
    const y = PODH + 4 + f * 4;
    for (const [w, d, x, z] of [[50, 13, 0, -18.5], [50, 13, 0, 18.5], [13, 24, -18.5, 0], [13, 24, 18.5, 0]]) kit.box(atrium, [w, 0.5, d], 0xd9d4cb, [x, y, z]);
  }
  const lightMat = kit.mat(0xffe6a0, { emissive: 0xffd27a, emissiveIntensity: 0.9, transparent: true, opacity: 0.25, unique: true });
  const beam = kit.box(atrium, [22, 60, 22], 0, [0, PODH + 4.6, 0], { material: lightMat }); beam.castShadow = false;
  const rays = [];
  for (let n = 0; n < 6; n++) { const r = kit.rod(atrium, [-8 + n * 3.2, PODH + 70, -6 + (n % 3) * 4], [-4 + n * 2, PODH + 5, -2 + (n % 3) * 2], 0.5, 0, { material: lightMat }); rays.push(r); }
  const bankers = kit.crowd(atrium, 26, [-20, -20, 20, 20], PODH + 4.3, 31);
  for (const x of [-14, 0, 14]) kit.box(atrium, [8, 1.1, 1.6], 0x8a6a4a, [x, PODH + 4.3, 12]);
  atrium.visible = false;

  // ---------------- naive version: a fat square box with a forest of columns ----------------
  const boxMat = new THREE.MeshStandardMaterial({ map: glassTexture(THREE, 3), roughness: 0.3, metalness: 0.3, transparent: true });
  const boxTex = boxMat.map.clone(); boxTex.repeat.set(52 / 12, 300 / 16); boxTex.needsUpdate = true; boxMat.map = boxTex;
  const naiveG = new THREE.Group(); scene.add(naiveG);
  const naive = kit.box(naiveG, [52, 300, 52], 0, [0, 0, 0], { material: boxMat });
  const forest = new THREE.Group(); naiveG.add(forest);
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) kit.box(forest, [1.4, 300, 1.4], 0, [i * 7.5, 0, j * 7.5], { material: icMat });
  naiveG.visible = false;

  // wind: streaks + big arrows
  const windMat = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6, transparent: true, opacity: 0.75, unique: true });
  const streaks = [], rW = rng(9);
  for (let n = 0; n < 90; n++) {
    const m = kit.box(scene, [26 + rW() * 30, 0.5, 0.5], 0, [0, 0, 0], { material: windMat }); m.castShadow = false;
    streaks.push({ m, y: 8 + rW() * 320, z: -90 + rW() * 190, v: 90 + rW() * 70, ph: rW() * 900 });
  }
  const arrowMat = kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.3, unique: true });
  const arrows = [60, 140, 220].map((y, n) => { const a = arrow(scene, 46, 2.2, arrowMat); a.rotation.y = Math.PI; a.position.set(-14 + n * 14, y, 110); a.userData.y = y; a.visible = false; return a; });

  // steel pile on the lot south of the site
  const PILE = [0, 0, 112];
  const beams = [], beamMat = kit.mat(0x6d7885, { metalness: 0.4, roughness: 0.5 });
  for (let L = 0; L < 14; L++) for (let q = 0; q < 8; q++) {
    const rot = L % 2 ? Math.PI / 2 : 0, o = (q - 3.5) * 2.4;
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [18, 0.25, 1.4], 0, [0, 0, 0], { material: beamMat }); kit.box(g, [18, 1.1, 0.25], 0, [0, 0.25, 0], { material: beamMat }); kit.box(g, [18, 0.25, 1.4], 0, [0, 1.35, 0], { material: beamMat });
    const home = new THREE.Vector3(PILE[0] + (rot ? o : 0), L * 1.62, PILE[2] + (rot ? 0 : o));
    g.rotation.y = rot; g.position.copy(home); g.visible = false;
    beams.push({ g, home, L, n: beams.length, spin: (q % 2 ? 1 : -1) });
  }
  const NB = beams.length;

  // bamboo stalk (S6)
  const bamboo = new THREE.Group(); bamboo.position.set(-46, 0, 52); scene.add(bamboo);
  const bSeg = [];
  for (let k = 0; k < 5; k++) {
    const g = new THREE.Group(); g.position.y = k * 16; bamboo.add(g);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 15.2, 12), kit.mat(0x7fb04a)); c.position.y = 7.6; c.castShadow = true;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.8, 12), kit.mat(0x5f8a35)); ring.position.y = 15.4;
    g.add(c, ring);
    if (k > 0) for (const s of [-1, 1]) { const lf = new THREE.Mesh(new THREE.ConeGeometry(1.2, 9, 4), kit.mat(0x6faa55)); lf.position.set(s * 4.5, 15, 0); lf.rotation.z = -s * 1.1; g.add(lf); }
    bSeg.push(g);
  }
  bamboo.visible = false;

  // cut lines for the plan slice (S5)
  const cutMat = kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.6, unique: true });
  const cuts = [kit.rod(scene, [-A - 6, PODH + 3, -A - 6], [A + 6, PODH + 3, A + 6], 0.7, 0, { material: cutMat }), kit.rod(scene, [A + 6, PODH + 3, -A - 6], [-A - 6, PODH + 3, A + 6], 0.7, 0, { material: cutMat })];
  cuts.forEach(c => (c.visible = false));
  // dimension line (S17)
  const dimMat = kit.mat(0xffd24a, { emissive: 0xffb000, emissiveIntensity: 0.5, unique: true });
  const dimX = A + 16, dimZ = A + 16;
  const dim = kit.rod(scene, [dimX, 0, dimZ], [dimX, ROOF, dimZ], 0.9, 0, { material: dimMat });
  const dimCap = kit.box(scene, [10, 0.9, 0.9], 0, [dimX, ROOF, dimZ], { material: dimMat, center: true });
  dim.visible = false; dimCap.visible = false;

  // ---------------- traffic, trams, ferries, people ----------------
  const cars = [], rCar = rng(77);
  const carPath = n => {
    if (n < 16) return { kind: 'x', z: n % 2 ? -60 : -68, dir: n % 2 ? 1 : -1, x0: rCar() * 1200 };
    if (n < 26) return { kind: 'z', x: n % 2 ? -25 : -15, dir: n % 2 ? 1 : -1, z0: rCar() * 230 };
    if (n < 34) return { kind: 'ramp', x: RAMP.x + (n % 2 ? 3 : -3), dir: n % 2 ? 1 : -1, z0: rCar() * 162 };
    return { kind: 'xs', z: n % 2 ? 68 : 74, dir: n % 2 ? 1 : -1, x0: rCar() * 1200 };
  };
  for (let n = 0; n < 42; n++) cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]), path: carPath(n), v: 11 + rCar() * 6 });
  const trams = [];
  for (let n = 0; n < 4; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [12, 2.6, 2.6], 0x2f7a4a, [0, 0.3, 0]); kit.box(g, [12.05, 0.5, 2.65], 0xf1ead8, [0, 2.9, 0]); kit.box(g, [12, 1.6, 2.6], 0x2f7a4a, [0, 3.4, 0]);
    kit.box(g, [12.1, 0.9, 2.7], 0x2d3a46, [0, 1.5, 0]); kit.box(g, [12.1, 0.8, 2.7], 0x2d3a46, [0, 3.7, 0]);
    trams.push({ g, x0: n * 300, dir: n % 2 ? 1 : -1 });
  }
  const ferries = [];
  for (let n = 0; n < 9; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [26, 3, 8], 0x2f7a4a, [0, -0.6, 0]); kit.box(g, [20, 2.6, 7], 0xf4f1ea, [0, 2.4, 0]); kit.box(g, [14, 0.5, 7.4], 0x2f7a4a, [0, 5, 0]);
    const wake = kit.box(g, [40, 0.05, 5], 0xe8f4fa, [-30, -0.5, 0]); wake.castShadow = false;
    ferries.push({ g, z: HZ - 40 - n * 50, v: (n % 2 ? 1 : -1) * (8 + n), x0: n * 260 });
  }
  const walkers = kit.crowd(scene, 70, [-300, -55, 300, -51], 0, 12).concat(kit.crowd(scene, 40, [-46, HZ, -40, -80], 0, 13), kit.crowd(scene, 40, [0, HZ, 6, -80], 0, 14));
  walkers.forEach((p, n) => { p.userData.home = p.position.clone(); p.userData.v = (n % 2 ? 1 : -1) * (1.2 + (n % 4) * 0.3); p.userData.ax = n < 70 ? 'x' : 'z'; });

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 3.2); gus.visible = false;
  // slide path: one diagonal of the lowest X on the south face, from near its top to the podium
  const gd = diags.find(d => d.face === 'S' && d.k === 0 && d.top[0] < 0);
  const gA = new THREE.Vector3(...gd.top), gB = new THREE.Vector3(...gd.bot);
  const gStart = gA.clone().lerp(gB, 0.12), gEnd = gA.clone().lerp(gB, 0.9);
  const gusK = u => ease.inOut(clamp((u - 0.22) / 0.62));                  // 0 while landing, then the slide

  // ---------------- labels ----------------
  const lblWind = kit.label(scene, 'WIND LOAD × 2', [0, 0, 0], 4);
  const lblHalf = kit.label(scene, '½ THE STEEL', [0, 0, 0], 4);
  const lblCols = kit.label(scene, '4 CORNER COLUMNS', [0, 0, 0], 4);
  const lblAtr = kit.label(scene, '15-STORY ATRIUM', [0, 0, 0], 4);
  const lbl315 = kit.label(scene, '315 m', [0, 0, 0], 4);
  const lbl1990 = kit.label(scene, '1990', [0, 0, 0], 4, { color: '#ffd24a' });
  const title = kit.label(scene, 'BANK OF CHINA TOWER', [0, 0, 0], 4);
  const sub = kit.label(scene, 'Hong Kong · I. M. Pei', [0, 0, 0], 4);
  const wheee = kit.bubble(scene, 'Wheee!', [0, 0, 0], 4.2);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 3.2);
  const huds = [lblWind, lblHalf, lblCols, lblAtr, lbl315, lbl1990, title, sub];
  huds.forEach(s => (s.visible = false)); wheee.visible = false; next.visible = false;

  // ---------------- helpers ----------------
  const popK = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  // growth of the shafts: S5 slab, S6 all four rise, S7 they stop one by one
  const Hcur = t => {
    if (t < T0(6)) return PODH + 2.5;
    if (t < T0(7)) return lerp(PODH + 2.5, 128, prog(t, T0(6) + 0.2, D(6) - 0.3, ease.out));
    return lerp(128, 300, prog(t, T0(7), D(7) * 0.86, ease.inOut));
  };
  const xray = t => Math.max(
    t >= T0(8) && t < T0(11) + 0.4 ? prog(t, T0(8), 0.5) * (1 - prog(t, T0(11), 0.4)) : 0,
    t >= T0(14) + 0.5 && t < T0(16) ? prog(t, T0(15), 0.5) : 0);

  // ---------------- timeline ----------------
  let dir = null;
  on(t => {
    focusSun(0, 0);
    setGolden(prog(t, T0(18) - 0.3, 1.6));

    // traffic & life
    cars.forEach(c => {
      const p = c.path, g = c.g;
      if (p.kind === 'x' || p.kind === 'xs') { const x = -600 + (((p.x0 + p.dir * c.v * t) % 1200) + 1200) % 1200; g.position.set(x, 0, p.z); g.rotation.y = p.dir > 0 ? 0 : Math.PI; }
      else if (p.kind === 'z') { const z = HZ + (((p.z0 + p.dir * c.v * t) % 228) + 228) % 228; g.position.set(p.x, 0, z); g.rotation.y = p.dir > 0 ? -Math.PI / 2 : Math.PI / 2; }
      else { const z = RAMP.z0 + (((p.z0 + p.dir * c.v * t) % 162) + 162) % 162; g.position.set(p.x, rampY(z), z); g.rotation.y = p.dir > 0 ? -Math.PI / 2 : Math.PI / 2; }
    });
    trams.forEach(m => { const x = -600 + (((m.x0 + m.dir * 7 * t) % 1200) + 1200) % 1200; m.g.position.set(x, 0, m.dir > 0 ? -59 : -69); });
    ferries.forEach(f => { const x = -900 + (((f.x0 + f.v * t) % 1800) + 1800) % 1800; f.g.position.set(x, 0, f.z); f.g.rotation.y = f.v > 0 ? 0 : Math.PI; });
    walkers.forEach(p => { const h = p.userData.home, v = p.userData.v; if (p.userData.ax === 'x') p.position.x = h.x + ((v * t) % 40); else p.position.z = Math.min(-80, h.z + ((v * t) % 30)); p.position.y = Math.abs(Math.sin(t * 8 + h.x)) * 0.12; });

    // wind streaks: S0, S2-S3, S8
    const windOn = t < T0(1) || (t >= T0(2) && t < T0(4)) || (t >= T0(8) && t < T0(9));
    streaks.forEach(s => { s.m.visible = windOn; if (windOn) s.m.position.set(220 - ((s.ph + s.v * t) % 440), s.y, s.z); });

    // naive box S1-S4
    const naiveOn = t >= T0(1) && t < T0(5);
    naiveG.visible = naiveOn;
    if (naiveOn) {
      const rise = prog(t, T0(1) + 0.1, 1.4, ease.out), sink = prog(t, T0(4), D(4) + 0.1, ease.in);
      naiveG.scale.y = Math.max(0.005, rise * (1 - sink));
      const xr = t < T0(2) ? prog(t, T0(1) + 2.0, 0.5) : 0;
      boxMat.opacity = 1 - 0.75 * xr; boxMat.depthWrite = xr < 0.5; forest.visible = xr > 0.2;
      naiveG.rotation.x = t >= T0(2) && t < T0(4) ? Math.sin((t - T0(2)) * 2.6) * 0.03 * prog(t, T0(2), 0.4) : 0;
    }
    arrows.forEach((a, n) => {
      a.visible = t >= T0(2) && t < T0(4);
      if (a.visible) { const k = prog(t, T0(2) + n * 0.15, 0.4, ease.back); a.scale.setScalar(Math.max(0.01, k * (t >= at(/twice/i, T0(3), T0(3) + 3) ? 1.6 : 1))); a.position.z = 112 - 10 * Math.abs(Math.sin(t * 3 + n)); a.position.y = a.userData.y; }
    });

    // steel pile: drops in during S3, half flies off in S11
    beams.forEach(b => {
      const ta = T0(3) + 0.8 + (b.n / NB) * (D(3) - 1.0);
      const showPile = t >= ta && t < T0(4) || (t >= T0(11) && t < T0(12));
      b.g.visible = showPile;
      if (!showPile) return;
      const p = b.home.clone();
      if (t < T0(4)) p.y += 40 * (1 - prog(t, ta, 0.35, ease.in));
      else if (b.n >= NB / 2) {
        const k = prog(t, T0(11) + 1.2 + (b.n - NB / 2) / NB * 2.0, 0.9, ease.in);
        p.y += 120 * k; p.x += b.spin * 30 * k; b.g.visible = k < 0.98; b.g.rotation.z = b.spin * k * 2;
      } else b.g.rotation.z = 0;
      b.g.position.copy(p);
    });

    // shafts: hidden before S5; slab + slice in S5; growth S6-S7
    const shOn = t >= T0(4) + 0.3;
    const H = Hcur(t);
    const apart = t >= T0(5) && t < T0(6) + 0.6 ? prog(t, T0(5) + 1.0, 0.7) * (1 - prog(t, T0(6), 0.6)) : 0;
    SH.forEach(s => {
      s.g.visible = shOn;
      s.g.scale.y = Math.max(0.004, Math.min(H, s.h) / s.h);
      s.g.position.set(s.n[0] * 9 * apart, 0, s.n[1] * 9 * apart);
    });
    masts.visible = t >= T0(7) + D(7) * 0.8;
    if (masts.visible) masts.scale.y = Math.max(0.01, prog(t, T0(7) + D(7) * 0.8, 0.6, ease.back));
    cuts.forEach((c, n) => kit.growRod(c, t >= T0(5) && t < T0(6) ? prog(t, T0(5) + 0.1 + n * 0.35, 0.5, ease.out) : 0));
    // bamboo grows segment by segment in S6
    bamboo.visible = t >= T0(6) && t < T0(7);
    bSeg.forEach((g, k) => { const s = prog(t, T0(6) + 0.2 + k * 0.6, 0.5, ease.back); g.visible = s > 0.01; g.scale.set(1, Math.max(0.01, s), 1); });

    // x-ray, sway (S8), braces (S10), inner columns vanish
    const xr = xray(t);
    glassMat.opacity = 1 - 0.78 * xr; glassMat.depthWrite = xr < 0.5;
    towerG.rotation.x = t >= T0(8) && t < T0(9) + 0.3 ? Math.sin((t - T0(8)) * 2.4) * 0.028 * prog(t, T0(8), 0.6) : 0;
    const colGone = prog(t, T0(10) + 2.8, 1.2, ease.in);
    innerCols.forEach((c, n) => { c.visible = t >= T0(8) && t < T0(11) && colGone < 0.99; c.scale.y = Math.max(0.01, 1 - colGone); });
    braces.forEach(b => kit.growRod(b.m, t >= T0(10) ? prog(t, T0(10) + 0.2 + (b.y / 300) * 2.2, 0.6, ease.out) : 0));
    corners.forEach(c => kit.growRod(c, t >= T0(10) ? prog(t, T0(10) + 0.2, 2.0, ease.out) : 0));
    colMat.emissiveIntensity = t >= T0(10) && t < T0(11) ? 0.9 * prog(t, T0(10) + 2.4, 0.6) : 0;
    const dotsOn = t >= T0(10) + 2.6 && t < T0(11) + 0.4;
    dots.forEach(d => {
      d.m.visible = dotsOn; if (!dotsOn) return;
      const u = ((t * 0.45 + d.ph) % 1);
      d.m.position.set(lerp(d.d.top[0], d.d.bot[0], u), lerp(d.d.top[1], d.d.bot[1], u), lerp(d.d.top[2], d.d.bot[2], u));
    });

    // gardens S12 -> S13
    const gOn = t >= T0(13);
    wedges.forEach(w => (w.visible = !gOn));
    terr.forEach(o => { o.g.visible = gOn; if (gOn) { const k = prog(t, T0(13) + 0.2 + o.k * 0.18, 0.45, ease.back); o.g.scale.set(1, Math.max(0.01, k), 1); } });
    pools.forEach((p, n) => { const k = prog(t, T0(13) + 1.4 + (n % NS) * 0.2, 0.6, ease.out); p.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k)); });
    falls.forEach(f => { f.m.visible = t >= T0(13) + 2.2; if (f.m.visible) { const u = ((t * 1.6 + f.q / 3) % 1); f.m.position.y = f.y - 0.4 - u * f.h; } });
    walls.forEach((w, n) => { w.visible = t >= T0(13) + 2.4; if (w.visible) { const k = prog(t, T0(13) + 2.4 + n * 0.15, 0.6, ease.out); w.scale.y = Math.max(0.01, 11 * k); } });
    strollers.forEach(s => {
      s.p.visible = t >= T0(13) + 2.6 && t < T0(14) + 0.1;
      const y = 0.5 + s.k * 2.3, z0 = -63 + s.k * 20;
      s.p.position.set(s.sx * 45 + Math.sin(t * 0.4 * s.v + s.ph) * 10, y, z0 + 17.5);
    });

    // atrium S15
    atrium.visible = t >= T0(15) && t < T0(16);
    if (atrium.visible) {
      const k = prog(t, T0(15) + 0.4, 1.2, ease.out);
      lightMat.opacity = 0.12 + 0.22 * k + 0.06 * Math.sin(t * 5);
      beam.scale.y = Math.max(0.01, k); beam.position.y = PODH + 4.6 + 60 * (1 - k);
      rays.forEach((r, n) => (r.visible = k > 0.5));
      bankers.forEach((p, n) => { const h = p.userData.h0 ?? (p.userData.h0 = p.position.clone()); p.position.x = h.x + Math.sin(t * 0.8 + n) * 3; });
    }

    // dimension line S17
    const dk = t >= T0(17) && t < T0(18) ? prog(t, T0(17) + 0.4, 1.6, ease.out) : 0;
    kit.growRod(dim, dk); dimCap.visible = dk > 0.98;

    // Gus: the gag (S16) and the sign-off (S19)
    let gusOn = false;
    gus.rotation.set(0, 0, 0);
    if (t >= T0(16) && t < T0(17)) {
      gusOn = true; const u = clamp((t - T0(16)) / D(16)), gk = gusK(u);
      const land = prog(u, 0, 0.2, ease.out);
      const p = gStart.clone().lerp(gEnd, gk);
      p.y += 1.0 + (1 - land) * 14; p.x += (1 - land) * 10; p.z += 1.2;
      gus.position.copy(p);
      gus.rotation.y = Math.PI * 0.95;                      // beak toward -x (the way he slides)
      gus.rotation.z = gk > 0 && gk < 1 ? -0.9 + Math.sin(t * 18) * 0.15 : 0;
      gus.rotation.x = gk >= 1 ? 0 : (u > 0.2 && u < 0.26 ? Math.sin(t * 40) * 0.3 : 0);
      gus.userData.flap(t, land < 0.98 || (gk > 0.05 && gk < 0.95));
    } else if (t >= T0(19) - 0.1) {
      gusOn = true; const k = prog(t, T0(19) - 0.1, 1.1, ease.out);
      gus.position.set(gusPerch.x + lerp(20, 0, k), gusPerch.y + 0.3 + lerp(14, 0, k), gusPerch.z + lerp(16, 0, k));
      gus.rotation.y = 0.8 + Math.sin(t * 2) * 0.2 * (k > 0.98); gus.userData.flap(t, k < 0.98);
      gus.scale.setScalar(1.6);
    }
    if (t < T0(19) - 0.1) gus.scale.setScalar(3.2);
    gus.visible = gusOn;

    // camera for this frame (so overlays can be placed in screen space / kept out of the caption band)
    dir.apply(t);
    const H2 = (s, t0, t1, fx, fy, fh) => { if (t >= t0 && t < t1) hud(camera, s, fx, fy, fh, popK(t, t0)); else s.visible = false; };
    H2(lblWind, at(/twice/i, T0(3), T0(3) + 2), T0(4), 0.5, 0.15, 0.075);
    H2(lblCols, T0(10) + 2.6, T0(11), 0.5, 0.15, 0.07);
    H2(lblHalf, at(/half/i, T0(11), T0(11) + 2.5), T0(12), 0.5, 0.15, 0.08);
    H2(lblAtr, T0(15) + 0.6, T0(16), 0.5, 0.14, 0.07);
    H2(lbl315, at(/315|three/i, T0(17), T0(17) + 1.5), T0(18), 0.5, 0.12, 0.09);
    H2(lbl1990, at(/1990|nineteen/i, T0(17), T0(17) + 3.5), T0(18), 0.5, 0.31, 0.075);
    H2(title, T0(18) + 0.6, T0(19), 0.5, 0.13, 0.075);
    H2(sub, T0(18) + 1.1, T0(19), 0.5, 0.27, 0.05);
    // bubbles anchored to Gus, kept above or below the caption band
    if (t >= T0(16) + D(16) * 0.3 && t < T0(17)) {
      const k = popK(t, T0(16) + D(16) * 0.3); kit.popScale(wheee, k);
      wheee.position.copy(gus.position).add(new THREE.Vector3(1.5, 4.5, 0)); avoidBand(camera, wheee);
    } else wheee.visible = false;
    if (t >= T0(19) + 1.0) {
      kit.popScale(next, popK(t, T0(19) + 1.0));
      next.position.copy(gusPerch).add(new THREE.Vector3(0.6, 3.6, 0)); avoidBand(camera, next);
    } else next.visible = false;
  });

  // ---------------- camera ----------------
  scene.updateMatrixWorld(true);
  const cityMeshes = cityGrp.children;
  const clearTo = p => [[0, 90, 0], [0, 200, 0], [0, 300, 0]].every(q => kit.isClear(cityMeshes, p, q, 2));
  let R0 = [320, 150, -520], R1 = [210, 190, -380];
  for (const [a, b] of [[[320, 120, -520], [210, 170, -380]], [[260, 150, -560], [170, 200, -400]], [[200, 180, -600], [120, 220, -420]], [[150, 220, -650], [90, 250, -460]]]) {
    if (clearTo(a) && clearTo(b)) { R0 = a; R1 = b; break; }
  }
  if (!clearTo(R0) || !clearTo(R1)) console.error('boc: reveal view blocked');
  dir = new Director(camera);
  const u16 = D(16);
  const camEase16 = u => 0.12 * u + 0.88 * gusK(u);
  const gOff = new THREE.Vector3(10, 6, 30);
  dir.add({ t0: 0, from: { pos: [-20, 24, -300], look: [-14, 22, -200] }, to: { pos: [-16, 52, -112], look: [10, 10, 0] }, ease: ease.linear, push: 0, drift: 0.15 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 200, radius2: 175, height: 30, height2: 120, a0: 0.5, a1: 0.05, lookY: 130 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [62, 150, 98], look: [0, 165, 0] }, to: { pos: [95, 42, 215], look: [0, 45, 80] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .add({ t0: T0(4), from: { pos: [120, 170, 190], look: [0, 30, 0] }, to: { pos: [14, 125, 52], look: [0, 0, 0] }, ease: ease.inOut, push: 0, drift: 0.7 })
    .add({ t0: T0(6), from: { pos: [-92, 20, 138], look: [-25, 40, 10] }, to: { pos: [-100, 75, 146], look: [-15, 90, 0] }, push: 0, drift: 0.25 })
    .add({ t0: T0(7), from: { pos: [115, 95, 150], look: [0, 125, 0] }, to: { pos: [95, 320, 135], look: [0, 290, 0] }, ease: ease.inOut, push: 0, drift: 0.3 })
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 230, radius2: 195, height: 90, height2: 190, a0: -0.35, a1: 0.5, lookY: 150 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [44, 32, 50], look: [24, 42, 26] }, to: { pos: [210, 150, 240], look: [0, 140, 0] }, ease: ease.inOut, push: 0, drift: 0.25 })
    .add({ t0: T0(11), from: { pos: [48, 14, 158], look: [0, 10, 112] }, to: { pos: [-34, 24, 172], look: [0, 26, 95] }, push: 0, drift: 0.2 })
    .add({ t0: T0(12), from: { pos: [-100, 4, -64], look: [-45, 8, -20] }, to: { pos: [6, 34, -112], look: [44, 6, -10] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .add({ t0: T0(14), from: { pos: [70, 30, 160], look: [0, 40, 0] }, to: { pos: [46, 46, 70], look: [0, 40, 0] }, push: 0, drift: 0.35 })
    .add({ t0: T0(16), from: { pos: gStart.clone().add(gOff), look: gStart.clone() }, to: { pos: gEnd.clone().add(gOff), look: gEnd.clone() }, ease: camEase16, push: 0, drift: 0.15 })
    .add({ t0: T0(17), from: { pos: [70, 6, 110], look: [0, 120, 0] }, to: { pos: [95, 140, 300], look: [0, 190, 0] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .add({ t0: T0(18), from: { pos: R0, look: [0, 150, 0] }, to: { pos: R1, look: [0, 200, 0] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .add({ t0: T0(19), orbit: { center: [gusPerch.x, gusPerch.y, gusPerch.z], radius: 15, radius2: 9, height: 9, height2: 3.5, a0: 2.9, a1: 0.7, lookY: -1.5 }, push: 0 });
  dir.punch([T0(2), at(/twice/i, T0(3)), T0(4), T0(9), at(/four/i, T0(10)), at(/half/i, T0(11)), T0(14), at(/15|fifteen/i, T0(15)), T0(16) + D(16) * 0.22,
    at(/315|three/i, T0(17)), at(/1990|nineteen/i, T0(17)), T0(18) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // framing sanity: blocked close shots, camera inside buildings
  scene.updateMatrixWorld(true);
  const occ = []; towerG.traverse(o => o.isMesh && o !== beam && occ.push(o));
  if (!kit.isClear(occ, gStart.clone().add(gOff).toArray(), gStart.toArray(), 2)) console.error('boc: Gus shot blocked');
  const bad = [];
  for (let t = 0; t < timing.duration; t += 0.2) {
    dir.apply(t); const p = camera.position;
    if (solids.some(([x0, x1, z0, z1, h]) => p.x > x0 - 2 && p.x < x1 + 2 && p.z > z0 - 2 && p.z < z1 + 2 && p.y < h + 2)) bad.push(t.toFixed(1));
    if (Math.abs(p.x) < A + 3 && Math.abs(p.z) < A + 3 && p.y < ROOF + 5) bad.push('T' + t.toFixed(1));
  }
  if (bad.length) console.error('boc: camera inside a building at ' + bad.join(','));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.2, at(/twice/i, T0(3), T0(3) + 2), T0(5) + 0.1, T0(10) + 2.6, at(/half/i, T0(11), T0(11) + 2), T0(15) + 0.6, at(/315|three/i, T0(17), T0(17) + 1), T0(18) + 0.6, T0(19) + 1.0]
    .forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + 1.2, type: 'thud' }, { t: T0(3) + 2.6, type: 'thud' }, { t: T0(7) + D(7) * 0.86, type: 'ding' }, { t: T0(10) + 2.8, type: 'ding' },
    { t: T0(16) + D(16) * 0.84, type: 'thud' }, { t: T0(18) + 0.3, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`boc: ${braces.length} brace members, ${dots.length} load dots, ${cA.length + cB.length} city blocks, ${NB} beams`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
