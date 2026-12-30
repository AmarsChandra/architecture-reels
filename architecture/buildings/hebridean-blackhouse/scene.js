// Hebridean blackhouse (taigh-dubh), Isle of Lewis: a warm house on a treeless, windswept island.
// Windy moor hook, a naive thin stone ring with a tall roof (draughty, roof blows off), a double dry-stone wall with an
// earth core (~1.5 m), the roof set on the inner wall so rain runs into the core, the tall roof as a sail, squashed low and
// round, heather ropes + stone weights, driftwood timbers, a peat fire with no chimney, smoke through the thatch,
// Gus's peat-smoked marshmallow, sooty thatch spread on the fields, cows in the byre end, 19 m / 1964, golden reveal,
// Gus on a dyke above the shore. One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, lakeTex, speckTex, instYXZ, withFollow, placeHud, headPivot, thatchTex, stoneTex, roofShell, boxUV } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  renderer.localClippingEnabled = true;

  const SN = { hook: 0, naive: 1, gale: 2, dbl: 3, thick: 4, twist: 5, seal: 6, sail: 7, low: 8, ropes: 9, drift: 10, fire: 11, smoke: 12, gag1: 13, gag2: 14, strip: 15, cows: 16, last: 17, reveal: 18, follow: 19 };

  // ---------------- constants (metres) ----------------
  const WI = 1.8, LI = 9.25;                 // interior half-width / half-length (18.5 m inside)
  const TS = 0.45, TC = 0.6, WT = 1.5;       // skin, core, total wall thickness
  const HI = 1.9, HC = 1.72, HO = 1.66;      // inner skin top (roof seat), core/grass top, outer skin top
  const RW = 2.1, RH = 1.9, LS = LI - 1.7;   // roof radius (z and hipped ends), roof rise, straight half-length
  const FX = -3.0;                           // peat fire
  const GS = 0.4;                            // Gus scale
  const SEA_Z = -38, BEACH_Z = -31;
  const DYKE = { x0: 2, x1: 22, z: -11, h: 1.0, d: 0.62 };
  const GEND = V3(12, DYKE.h, DYKE.z);       // Gus at the end
  const occB = [], vOcc = [];               // camera no-go boxes [x0,y0,z0,x1,y1,z1] (vOcc: village, only once it shows)
  const wn = {};

  // ---------------- clipping planes (section / cutaway / strip) ----------------
  const planeX = new THREE.Plane(V3(-1, 0, 0), 1e4);   // section: keep x <= c
  const planeZ = new THREE.Plane(V3(0, 0, 1), 1e4);    // cutaway: keep z >= -c
  const planeS = new THREE.Plane(V3(1, 0, 0), 1e4);    // strip: keep x >= -c
  const CL = [planeX, planeZ];

  // ---------------- materials ----------------
  const moorTex = speckTex(11, '#7f9160', 1800, 0.05); moorTex.repeat.set(600, 600);
  const sandTex = speckTex(12, '#bdb294', 1400, 0.05); sandTex.repeat.set(200, 8);
  const stTex = stoneTex(4, 0.42); stTex.repeat.set(1, 1);
  const stTexN = stoneTex(9, 0.45);
  const stoneMat = new THREE.MeshStandardMaterial({ map: stTex, color: 0xc9c4b8, roughness: 0.95 });
  const naiveMat = new THREE.MeshStandardMaterial({ map: stTexN, color: 0xc4beb2, roughness: 0.95 });
  const earthMat = new THREE.MeshStandardMaterial({ map: speckTex(21, '#7a5a3c', 1500, 0.08, 128), roughness: 1 });
  const grassTopMat = new THREE.MeshStandardMaterial({ map: speckTex(22, '#7f9a58', 900, 0.06, 128), roughness: 1 });
  const thTex = thatchTex(3); thTex.repeat.set(6, 2);
  const thatchOld = new THREE.MeshStandardMaterial({ map: thTex, color: 0xc29d5e, roughness: 0.95, side: THREE.DoubleSide, clippingPlanes: [planeX, planeZ, planeS] });
  const thatchNew = new THREE.MeshStandardMaterial({ map: thTex, color: 0xcfa862, roughness: 0.95, side: THREE.DoubleSide, clippingPlanes: CL });
  const thatchIn = new THREE.MeshStandardMaterial({ map: thTex, color: 0x6a5a44, roughness: 1, side: THREE.DoubleSide, clippingPlanes: CL });
  const prismMat = new THREE.MeshStandardMaterial({ map: thTex, color: 0xc29d5e, roughness: 0.95, side: THREE.DoubleSide, clippingPlanes: CL });
  const naiveRoofMat = new THREE.MeshStandardMaterial({ map: thTex, color: 0xc7a565, roughness: 0.95 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8a7a66, roughness: 0.95, clippingPlanes: CL });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x5e4a36, roughness: 1, clippingPlanes: CL });
  const weightMat = new THREE.MeshStandardMaterial({ map: stTexN, color: 0xb8b2a6, roughness: 0.95, clippingPlanes: CL });
  const floorMat = new THREE.MeshStandardMaterial({ map: speckTex(23, '#5c4634', 900, 0.06, 128), roughness: 1, clippingPlanes: [planeX] });

  // ---------------- ground, beach, sea, hills ----------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), new THREE.MeshStandardMaterial({ map: moorTex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, 2500 + BEACH_Z); ground.receiveShadow = true; scene.add(ground);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(5000, 14), new THREE.MeshStandardMaterial({ map: sandTex, roughness: 1 }));
  sand.rotation.x = -Math.PI / 2; sand.position.set(0, 0.0, BEACH_Z - 4); sand.receiveShadow = true; scene.add(sand);
  const lTex = lakeTex(3); lTex.repeat.set(150, 150);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 3000), new THREE.MeshStandardMaterial({ map: lTex, color: 0x9dbcc4, roughness: 0.35, metalness: 0.1 }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.05, SEA_Z - 1500); sea.receiveShadow = true; scene.add(sea);
  const foam = kit.box(scene, [5000, 0.04, 1.4], 0xf4f1ea, [0, 0.03, SEA_Z + 0.4]);
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x77885e, roughness: 1, flatShading: true });
  const hillMat2 = new THREE.MeshStandardMaterial({ color: 0x8a8a6a, roughness: 1, flatShading: true });
  const rH = rng(91);
  for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), n % 3 ? hillMat : hillMat2); m.scale.set(260 + rH() * 260, 40 + rH() * 70, 180 + rH() * 120); m.position.set(-1600 + n * 220 + rH() * 80, -12, 560 + rH() * 260); scene.add(m); }
  // headlands across the bay
  for (let n = 0; n < 5; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), hillMat); m.scale.set(200 + n * 40, 30 + n * 8, 90); m.position.set(-700 + n * 380, -8, -520 - n * 30); scene.add(m); }

  // ---------------- moor detail: tufts, heather, rocks, peat stacks, lazybeds ----------------
  const heroZone = (x, z, m = 0) => Math.abs(x) < LI + WT + 3 + m && Math.abs(z) < WI + WT + 3 + m;
  const BEDS = { x0: -12, x1: 12, z0: 7.5, z1: 17 };
  const inBeds = (x, z, m = 0) => x > BEDS.x0 - m && x < BEDS.x1 + m && z > BEDS.z0 - m && z < BEDS.z1 + m;
  const nearDyke = (x, z) => x > DYKE.x0 - 1 && x < DYKE.x1 + 1 && Math.abs(z - DYKE.z) < 1.5;
  const tuftL = [], rockL = [];
  const rT = rng(17);
  for (let n = 0; n < 16000 && tuftL.length < 7000; n++) {
    const x = -110 + rT() * 170, z = BEACH_Z + 2 + rT() * 95;
    if (heroZone(x, z, -2) || inBeds(x, z) || nearDyke(x, z)) continue;
    const h = 0.18 + rT() * 0.35, k = rT();
    tuftL.push({ p: [x, h / 2, z], s: [0.35 + rT() * 0.3, h, 0.35 + rT() * 0.3], ry: rT() * 3, c: k < 0.25 ? 0x7d6a72 : k < 0.6 ? 0x76885a : k < 0.85 ? 0x8c9466 : 0x6f7d52 });
  }
  // hook corridor: taller heather close to the flight line, plus a dry-stone dyke running alongside it
  const HKP = [[-62, 46], [-46, 34], [-31, 22], [-19, 12], [-10, 3], [-4, -6]];
  const hookDist = (x, z) => { let m = 1e9; for (let i = 0; i < HKP.length - 1; i++) { const [ax, az] = HKP[i], [bx, bz] = HKP[i + 1], dx = bx - ax, dz = bz - az, k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); m = Math.min(m, Math.hypot(x - ax - k * dx, z - az - k * dz)); } return m; };
  for (let n = 0; n < 12000; n++) {
    const i = Math.floor(rT() * (HKP.length - 2)), u = rT(), x = lerp(HKP[i][0], HKP[i + 1][0], u) + (rT() - 0.5) * 16, z = lerp(HKP[i][1], HKP[i + 1][1], u) + (rT() - 0.5) * 16;
    const dd = hookDist(x, z); if ((dd > 1.7 && dd < 2.9) || heroZone(x, z, -2) || inBeds(x, z)) continue;
    const h = dd < 1.3 ? 0.12 + rT() * 0.25 : 0.35 + rT() * 0.55, k = rT();
    tuftL.push({ p: [x, h / 2, z], s: [0.4 + rT() * 0.3, h, 0.4 + rT() * 0.3], ry: rT() * 3, c: k < 0.35 ? 0x7d6a72 : k < 0.7 ? 0x76885a : 0x8c9466 });
  }
  instYXZ(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), tuftL, false, new THREE.ConeGeometry(0.5, 1, 5));
  { const dykeMat = new THREE.MeshStandardMaterial({ map: stTex, color: 0xc2bcb0, roughness: 0.95 });
    for (let i = 0; i < 4; i++) { const [ax, az] = HKP[i], [bx, bz] = HKP[i + 1], L = Math.hypot(bx - ax, bz - az), nx = (bz - az) / L, nz = -(bx - ax) / L, cx = (ax + bx) / 2 - nx * 2.3, cz = (az + bz) / 2 - nz * 2.3;
      const m = new THREE.Mesh(boxUV(new THREE.BoxGeometry(L + 1.2, 1.1, 0.6).translate(0, 0.55, 0), 1.6), dykeMat); m.position.set(cx, 0, cz); m.rotation.y = -Math.atan2(bz - az, bx - ax); m.castShadow = m.receiveShadow = true; scene.add(m); } }
  for (let n = 0; n < 4000 && rockL.length < 420; n++) {
    const x = -110 + rT() * 170, z = BEACH_Z + 1 + rT() * 95;
    if (heroZone(x, z, 1) || inBeds(x, z, 1) || nearDyke(x, z)) continue;
    const s = 0.3 + rT() * 0.9;
    rockL.push({ p: [x, s * 0.2, z], s: [s * 1.3, s * 0.7, s], ry: rT() * 3, rx: rT() * 0.3, c: [0xaaa69c, 0x9c988e, 0xb3ada2][n % 3] });
  }
  instYXZ(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), rockL, true, new THREE.IcosahedronGeometry(0.5, 0));
  // lazybeds (raised strips) north of the house
  const bedL = [];
  for (let k = 0; k < 6; k++) bedL.push({ p: [0, 0.12, BEDS.z0 + 0.8 + k * 1.6], s: [BEDS.x1 - BEDS.x0, 0.24, 1.1], c: 0x7d8256 });
  instYXZ(scene, new THREE.MeshStandardMaterial({ map: (() => { const t = speckTex(24, '#ffffff', 700, 0.08, 128); t.repeat.set(1, 1); return t; })(), roughness: 1 }), bedL);
  // peat stacks
  const peatL = [];
  const peatStack = (x, z, ry, L = 3) => { for (let a = 0; a < 4; a++) peatL.push({ p: [x, 0.25 + a * 0.42, z], s: [L - a * 0.5, 0.45, 1.4 - a * 0.25], ry }); occB.push([x - L / 2 - 0.8, -1, z - L / 2 - 0.8, x + L / 2 + 0.8, 2.4, z + L / 2 + 0.8]); };
  peatStack(-15, 4, 0.2); peatStack(14.5, 5, -0.1, 2.6);
  // drystone dyke (Gus's final perch)
  { const L = DYKE.x1 - DYKE.x0; const m = kit.box(scene, [L, DYKE.h, DYKE.d], null, [(DYKE.x0 + DYKE.x1) / 2, DYKE.h / 2, DYKE.z], { material: new THREE.MeshStandardMaterial({ map: (() => { const t = stoneTex(14, 0.4); t.repeat.set(L / 2, 0.5); return t; })(), color: 0xc2bcb0, roughness: 0.95 }) }); m.castShadow = m.receiveShadow = true; m.position.y = 0; m.geometry.translate(0, DYKE.h / 2, 0); occB.push([DYKE.x0 - 0.4, -1, DYKE.z - 0.7, DYKE.x1 + 0.4, DYKE.h + 0.35, DYKE.z + 0.7]); }

  // ---------------- village blackhouses (appear for the reveal) ----------------
  const village = new THREE.Group(); scene.add(village); village.visible = false;
  const vRoofMat = new THREE.MeshStandardMaterial({ map: thTex, color: 0xb99659, roughness: 0.95 });
  const vWallMat = new THREE.MeshStandardMaterial({ map: (() => { const t = stoneTex(6, 0.42); t.repeat.set(4, 1); return t; })(), color: 0xc4beb2, roughness: 0.95 });
  const VH = [[-44, 21, 0.05, 6], [-22, 23, -0.08, 7], [24, 22, 0.1, 6.5], [46, 20, -0.05, 6], [-14, -23, 0.06, 6], [2, -27, -1.1, 5], [44, -24, -0.1, 6.5], [-36, -22, 0.03, 5.5]];
  const villageTops = [];
  VH.forEach(([x, z, ry, li]) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; village.add(g);
    const w = kit.box(g, [2 * li + 3, HO, 2 * WI + 3], null, [0, 0, 0], { material: vWallMat }); w.geometry.translate(0, HO / 2, 0); w.position.y = 0; w.castShadow = w.receiveShadow = true;
    const top = kit.box(g, [2 * li + 2.2, 0.08, 2 * WI + 2.2], null, [0, HO + 0.04, 0], { material: grassTopMat });
    const r = roofShell(THREE, RW, li - 1.7, vRoofMat, 16); r.position.y = HO; r.scale.y = RH / RW; g.add(r);
    for (let k = -2; k <= 2; k++) { const st = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), weightMat); st.position.set(k * li * 0.35, HO + 0.15, -(RW + 0.15)); g.add(st); }
    villageTops.push(V3(x, HO + RH * 0.9, z));
    vOcc.push([x - li - 2.5, -1, z - 4.2, x + li + 2.5, HO + RH + 0.6, z + 4.2]);
  });
  const villagers = [];
  for (let n = 0; n < 5; n++) { const p = kit.person(village, [0, 0, 0]); p.children[0].material = kit.mat([0x4f6f8f, 0x8a5a4a, 0x6f8a5a, 0x5a5a6a, 0x7a6a4a][n]); villagers.push(p); }
  const sheep = [];
  for (let n = 0; n < 9; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [0.9, 0.55, 0.55], 0xeeeae0, [0, 0.28, 0]);
    for (const [dx, dz] of [[0.3, 0.18], [0.3, -0.18], [-0.3, 0.18], [-0.3, -0.18]]) kit.box(g, [0.1, 0.3, 0.1], 0x2a2a2a, [dx, 0, dz]);
    const hd = new THREE.Group(); hd.position.set(0.5, 0.6, 0); g.add(hd); kit.box(hd, [0.3, 0.26, 0.24], 0x2a2a2a, [0.12, -0.08, 0]);
    const p = [[-30, 30], [-26, 33], [-36, 36], [-56, 26], [-60, 30], [20, 32], [24, 35], [30, 30], [-8, 34]][n];
    g.position.set(p[0], 0, p[1]); g.rotation.y = n * 1.7; sheep.push({ g, hd, ph: n });
  }

  // ---------------- naive house: one thin stone ring, tall gabled roof with eaves ----------------
  const naive = new THREE.Group(); scene.add(naive);
  const naiveWalls = new THREE.Group(); naive.add(naiveWalls);
  const NT = 0.4, NH = 1.8;
  for (const s of [-1, 1]) {
    const a = new THREE.Mesh(boxUV(new THREE.BoxGeometry(2 * (LI + NT), NH, NT).translate(0, NH / 2, 0), 1.6), naiveMat); a.position.z = s * (WI + NT / 2); naiveWalls.add(a);
    const b = new THREE.Mesh(boxUV(new THREE.BoxGeometry(NT, NH, 2 * WI).translate(0, NH / 2, 0), 1.6), naiveMat); b.position.x = s * (LI + NT / 2); naiveWalls.add(b);
  }
  naiveWalls.children.forEach(m => { m.castShadow = m.receiveShadow = true; });
  stTexN.repeat.set(1, 1);
  const prismGeo = (hw, h, len) => { const sh = new THREE.Shape(); sh.moveTo(-hw, 0); sh.lineTo(hw, 0); sh.lineTo(0, h); sh.lineTo(-hw, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2); g.rotateY(Math.PI / 2); return g; };
  const naiveRoof = new THREE.Group(); naiveRoof.position.y = NH; naive.add(naiveRoof);
  { const m = new THREE.Mesh(prismGeo(WI + NT + 0.6, 3.4, 2 * (LI + NT + 0.6)), naiveRoofMat); m.castShadow = m.receiveShadow = true; naiveRoof.add(m); }

  // ---------------- the blackhouse ----------------
  const hero = new THREE.Group(); scene.add(hero);
  const parts = {};                          // groups by name: sN_W, sN_E, sS_W, sS_E, eW, eE, cNW, cNE, cSW, cSE
  const layers = [];                         // {m, kind:'skin'|'core'|'grass', g}
  const LAY = [[0, TS, HI, stoneMat, 'skin'], [TS, TS + TC, HC - 0.06, earthMat, 'core'], [TS + TC, WT, HO, stoneMat, 'skin']];
  const mk = (name) => { const g = new THREE.Group(); hero.add(g); parts[name] = g; return g; };
  const addLayerBox = (g, w, h, d, x, z, mat, kind) => {
    const m = new THREE.Mesh(boxUV(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), 1.6, [x, 0, z]), mat); m.position.set(x, 0, z); m.userData.h = h; m.castShadow = m.receiveShadow = true; g.add(m); layers.push({ m, kind, g }); return m;
  };
  // long sides, split at x = 0
  for (const sz of [1, -1]) for (const half of ['W', 'E']) {
    const g = mk(`s${sz > 0 ? 'N' : 'S'}_${half}`);
    const x0 = half === 'W' ? -LI : 0, x1 = half === 'W' ? 0 : LI;
    LAY.forEach(([a, b, h, mat, kind]) => addLayerBox(g, x1 - x0, h, b - a, (x0 + x1) / 2, sz * (WI + (a + b) / 2), mat, kind));
    addLayerBox(g, x1 - x0, 0.1, TC + 0.06, (x0 + x1) / 2, sz * (WI + TS + TC / 2), grassTopMat, 'grass').position.y = HC - 0.07;
  }
  // end walls (z in [-WI, WI])
  for (const sx of [-1, 1]) {
    const g = mk(sx < 0 ? 'eW' : 'eE');
    LAY.forEach(([a, b, h, mat, kind]) => addLayerBox(g, b - a, h, 2 * WI, sx * (LI + (a + b) / 2), 0, mat, kind));
    addLayerBox(g, TC + 0.06, 0.1, 2 * WI, sx * (LI + TS + TC / 2), 0, grassTopMat, 'grass').position.y = HC - 0.07;
  }
  // rounded corners (quarter annuli), extruded upward
  const annQ = (r0, r1, a0) => { const sh = new THREE.Shape(); sh.absarc(0, 0, r1, a0, a0 + Math.PI / 2, false); if (r0 > 0) sh.absarc(0, 0, r0, a0 + Math.PI / 2, a0, true); else sh.lineTo(0, 0); return sh; };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const g = mk(`c${sz > 0 ? 'N' : 'S'}${sx < 0 ? 'W' : 'E'}`);
    const a0 = Math.atan2(-sz, sx) - Math.PI / 4;
    const addQ = (r0, r1, h, mat, kind, y0 = 0) => {
      const geo = new THREE.ExtrudeGeometry(annQ(r0, r1, a0), { depth: h, bevelEnabled: false, curveSegments: 10 }); geo.rotateX(-Math.PI / 2); geo.computeVertexNormals(); boxUV(geo, 1.6, [sx * LI, y0, sz * WI]);
      const m = new THREE.Mesh(geo, mat); m.position.set(sx * LI, y0, sz * WI); m.userData.h = h; m.castShadow = m.receiveShadow = true; g.add(m); layers.push({ m, kind, g }); return m;
    };
    LAY.forEach(([a, b, h, mat, kind]) => addQ(a, b, h, mat, kind));
    addQ(TS - 0.03, TS + TC + 0.03, 0.1, grassTopMat, 'grass', HC - 0.07);
  }
  // interior floor
  const floor = kit.box(hero, [2 * LI, 0.02, 2 * WI], null, [0, 0.005, 0], { material: floorMat }); floor.receiveShadow = true;
  // timber frame (couples + ridge), driftwood grey-brown
  const frame = new THREE.Group(); hero.add(frame);
  const couples = [];
  const NCP = 7;
  for (let k = 0; k < NCP; k++) {
    const x = -LS + k * (2 * LS) / (NCP - 1), g = new THREE.Group(); g.position.x = x; frame.add(g);
    for (const s of [-1, 1]) {
      const z0 = s * (RW - 0.25), y0 = HI, z1 = 0, y1 = HI + RH - 0.3, L = Math.hypot(z1 - z0, y1 - y0);
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, L, 6), woodMat); b.position.set(0, (y0 + y1) / 2, (z0 + z1) / 2); b.rotation.x = s * Math.atan2(Math.abs(z1 - z0), y1 - y0); b.castShadow = true; g.add(b);
    }
    couples.push(g);
  }
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2 * LS + 0.6, 6), woodMat); ridge.rotation.z = Math.PI / 2; ridge.position.y = HI + RH - 0.3; frame.add(ridge);
  // tall pointed roof sitting on the inner wall (S5-S8)
  const tallRoof = new THREE.Mesh(prismGeo(RW, 3.3, 2 * (LI + 0.35)), prismMat); tallRoof.position.y = HI; tallRoof.castShadow = tallRoof.receiveShadow = true; hero.add(tallRoof);
  // the low rounded roof: old (sooty) outer shell, fresh shell beneath, inner face
  const roof = new THREE.Group(); roof.position.y = HI; hero.add(roof);
  const roofScale = new THREE.Group(); roofScale.scale.y = RH / RW; roof.add(roofScale);
  const shellOld = roofShell(THREE, RW, LS, thatchOld); roofScale.add(shellOld);
  const shellNew = roofShell(THREE, RW - 0.05, LS, thatchNew); roofScale.add(shellNew);
  const shellIn = roofShell(THREE, RW - 0.28, LS, thatchIn); roofScale.add(shellIn);
  // ropes across the roof + stone weights at each end
  const ropes = [], weights = [];
  const roofPt = (x, th, off = 0.06) => { const ex = Math.max(0, Math.abs(x) - LS) * Math.sign(x); const rr = RW + off; return V3(Math.abs(x) > LS ? Math.sign(x) * LS + ex : x, HI + (RH / RW) * rr * Math.cos(th) * Math.sqrt(Math.max(0, 1 - (ex / rr) ** 2)), rr * Math.sin(th) * Math.sqrt(Math.max(0, 1 - (ex / rr) ** 2))); };
  const NR = 9;
  for (let k = 0; k < NR; k++) {
    const x = -LS - 0.6 + k * (2 * LS + 1.2) / (NR - 1);
    const pts = []; for (let n = 0; n <= 24; n++) pts.push(roofPt(x, -Math.PI / 2 + Math.PI * n / 24));
    pts.unshift(pts[0].clone().add(V3(0, -0.3, -0.05))); pts.push(pts[pts.length - 1].clone().add(V3(0, -0.3, 0.05)));
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.035, 5, false);
    const m = new THREE.Mesh(geo, ropeMat); m.castShadow = true; hero.add(m); m.userData.n = geo.index.count; ropes.push(m);
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), weightMat); w.scale.set(1.2, 1, 1); w.castShadow = true; w.userData.home = V3(pts[0].x, HI - 0.05, s * (RW + 0.12)); hero.add(w); weights.push({ w, k, s }); }
  }
  // interior: hearth, peat fire, box bed, dresser, partition, stool
  const interior = new THREE.Group(); hero.add(interior);
  for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; const st = kit.box(interior, [0.26, 0.1, 0.2], 0x8e877c, [FX + Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55]); st.rotation.y = -a; }
  const peats = [];
  const fireMat = new THREE.MeshStandardMaterial({ color: 0x4a2e1c, emissive: 0xff6a1e, emissiveIntensity: 0.9, roughness: 1 });
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const p = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.16), fireMat); p.position.set(FX + Math.cos(a) * 0.16, 0.1 + (k % 2) * 0.06, Math.sin(a) * 0.16); p.rotation.set(0.3 * Math.sin(k), -a, 0.25); interior.add(p); peats.push(p); }
  const glow = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.35, 7), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.75 })); glow.position.set(FX, 0.3, 0); interior.add(glow);
  const fireLight = new THREE.PointLight(0xff9a4a, 0, 8, 1.5); fireLight.position.set(FX, 0.7, 0); interior.add(fireLight);
  for (let k = 0; k < 8; k++) kit.box(interior, [0.4, 0.18, 0.25], 0x4f3a2a, [FX - 1.6 + (k % 4) * 0.42, Math.floor(k / 4) * 0.18, 1.45]);
  kit.box(interior, [1.6, 1.1, 1.9], 0x7a5e44, [-LI + 0.85, 0, 0.6]);                 // box bed
  kit.box(interior, [1.4, 1.5, 0.45], 0x6e563f, [-5.6, 0, WI - 0.25]);                  // dresser
  for (let k = 0; k < 3; k++) kit.box(interior, [0.22, 0.22, 0.03], 0xe8e2d4, [-6.0 + k * 0.38, 1.25, WI - 0.5]);
  kit.box(interior, [0.4, 0.4, 0.4], 0x7a5e44, [FX - 0.4, 0, 1.0]);                      // stool
  const PART_X = 3.4;
  kit.box(interior, [0.3, 1.0, 1.4], 0x9a948a, [PART_X, 0, 1.1]); kit.box(interior, [0.3, 1.0, 0.9], 0x9a948a, [PART_X, 0, -1.35]);
  kit.box(interior, [LI - PART_X, 0.03, 2 * WI], 0x6e6a4a, [(PART_X + LI) / 2, 0.0, 0]);   // straw in the byre
  interior.traverse(o => { if (o.isMesh) { o.castShadow = o !== glow; o.receiveShadow = true; } });
  // cows for the byre
  const cows = [];
  for (let n = 0; n < 2; n++) {
    const g = new THREE.Group(); hero.add(g);
    const col = n ? 0x7a4e32 : 0x4a3a30;
    kit.box(g, [1.7, 0.8, 0.75], col, [0, 0.7, 0]);
    const legs = [];
    for (const [dx, dz] of [[0.6, 0.25], [0.6, -0.25], [-0.6, 0.25], [-0.6, -0.25]]) { const l = new THREE.Group(); l.position.set(dx, 0.7, dz); g.add(l); kit.box(l, [0.16, 0.7, 0.16], col, [0, -0.7, 0]); legs.push(l); }
    const hd = new THREE.Group(); hd.position.set(0.9, 1.05, 0); g.add(hd); kit.box(hd, [0.5, 0.42, 0.42], col, [0.2, -0.2, 0]);
    for (const s of [-1, 1]) { const h = kit.box(hd, [0.06, 0.22, 0.06], 0xe8e0cc, [0.1, 0.08, s * 0.2]); h.rotation.x = s * 0.6; }
    cows.push({ g, hd, legs });
  }
  const heatRings = [];
  for (let n = 0; n < 6; n++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 32), new THREE.MeshBasicMaterial({ color: 0xffa860, transparent: true, opacity: 0.6, depthWrite: false })); m.rotation.y = Math.PI / 2; hero.add(m); heatRings.push(m); }
  // a crofter by the house (context)
  const crofter = kit.person(scene, [-13.5, 0, -5]); crofter.children[0].material = kit.mat(0x4f5f6f);
  const creel = kit.box(crofter, [0.4, 0.45, 0.25], 0x7a5e3a, [0, 1.15, -0.2]);

  // ---------------- driftwood logs on the beach (S10) ----------------
  const logs = [];
  for (let k = 0; k < NCP; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.3, 7), new THREE.MeshStandardMaterial({ color: 0x9a8e7e, roughness: 1 })); m.castShadow = true; scene.add(m); logs.push(m); }
  const LOG0 = k => V3(-5 + k * 1.6, 0.12, SEA_Z - 0.4 + (k % 3) * 0.7);

  // ---------------- wind streaks, rain, smoke, bugs, fertiliser strips ----------------
  const _o = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const NS = 90;
  const streakIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 2.2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, fog: false }), NS);
  streakIM.frustumCulled = false; scene.add(streakIM);
  const rS = rng(66), streaks = []; for (let n = 0; n < NS; n++) streaks.push({ a: rS(), b: rS(), c: rS(), ph: rS(), v: 0.8 + rS() * 0.4 });
  const NRN = 160;
  const rainIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.08, 6, 5), new THREE.MeshBasicMaterial({ color: 0x4fb4ff, fog: false }), NRN);
  rainIM.frustumCulled = false; scene.add(rainIM);
  const rRn = rng(5), drops = []; for (let n = 0; n < NRN; n++) drops.push({ z: rRn() * 2 - 1, x: 0.05 + rRn() * 0.25, ph: rRn(), v: 0.8 + rRn() * 0.4 });
  const NP = 120;
  const smokeIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x9c9c9c, transparent: true, opacity: 0.2, depthWrite: false }), NP);
  smokeIM.frustumCulled = false; smokeIM.renderOrder = 5; scene.add(smokeIM);
  const rP = rng(33), puffs = []; for (let n = 0; n < NP; n++) puffs.push({ a: rP(), b: rP(), c: rP(), ph: rP(), v: 0.8 + rP() * 0.4 });
  const bugs = [];
  for (let n = 0; n < 10; n++) { const m = kit.box(scene, [0.06, 0.04, 0.06], 0x222222, [0, 0, 0]); m.visible = false; bugs.push({ m, x: -LS + n * 1.6, th: (n % 2 ? 1 : -1) * (0.3 + (n % 3) * 0.3), dir: V3(Math.sin(n * 2.3), 0.6, Math.cos(n * 2.3)).normalize() }); }
  const NST = 8, strips = [];
  for (let k = 0; k < NST; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(RW, RW, 1.9, 12, 1, true, -0.9, 1.8), new THREE.MeshStandardMaterial({ map: thTex, color: 0x5a4632, roughness: 1, side: THREE.DoubleSide })); m.visible = false; m.castShadow = true; scene.add(m); strips.push(m); }
  const sprouts = [];
  { const rr = rng(71); for (let n = 0; n < 260; n++) sprouts.push({ p: [BEDS.x0 + 0.5 + rr() * (BEDS.x1 - BEDS.x0 - 1), 0.24, BEDS.z0 + 0.8 + Math.floor(rr() * 6) * 1.6 + (rr() - 0.5) * 0.7], s: [0.14, 0.3, 0.14], ry: rr() * 3, c: [0x6fa04a, 0x7fb055, 0x5e9440][n % 3] }); }
  { const rb = rng(81), pb = []; for (let n = 0; n < 1500; n++) { const s = 0.06 + rb() * 0.22; pb.push({ p: [-30 + rb() * 50, s * 0.25, BEACH_Z - 0.5 - rb() * 7], s: [s * 1.3, s * 0.6, s], ry: rb() * 3, c: [0xa8a296, 0x8f8a80, 0xb9b3a6, 0x6e6a5e][n % 4] }); } instYXZ(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), pb, false, new THREE.IcosahedronGeometry(0.5, 0)); }
  const sproutIM = instYXZ(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), sprouts, false, new THREE.ConeGeometry(0.5, 1, 4).translate(0, 0.5, 0));
  const manure = [];
  for (let k = 0; k < NST; k++) { const m = kit.box(scene, [1.8, 0.05, 0.9], 0x4a3a2a, [0, 0, 0]); m.visible = false; manure.push(m); }
  const stripLand = k => V3(BEDS.x0 + 2 + k * 2.8, 0.27, BEDS.z0 + 0.8 + (k % 5) * 1.6 + 0.0);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const stickPiv = new THREE.Group(); stickPiv.position.set(0.35, 0.72, -0.42); gus.add(stickPiv);
  const stickIn = new THREE.Group(); stickPiv.add(stickIn);
  { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.7, 5), new THREE.MeshStandardMaterial({ color: 0x8a7a62 })); st.rotation.z = -Math.PI / 2; st.position.x = 0.85; stickIn.add(st); }
  const mallowMat = new THREE.MeshStandardMaterial({ color: 0xfbf7ee, roughness: 0.8 });
  const mallow = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 12), mallowMat); mallow.rotation.z = Math.PI / 2; mallow.position.x = 1.62; stickIn.add(mallow);
  const GG = V3(FX - 1.05, 0, -0.35);      // Gus by the hearth, facing +x

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  Object.assign(wn, {
    wind0: wAt(/^wind/i, 0, 2.6), trees: wAt(/^trees/i, 0, T1(0) - 0.6),
    ring: wAt(/^ring/i, 1, T0(1) + 1.6), roof1: wAt(/^roof/i, 1, T1(1) - 0.6),
    whistle: wAt(/^whistl/i, 2, T0(2) + 1.2), peels: wAt(/^peel/i, 2, T1(2) - 1.0),
    two: wAt(/^two|^2/i, 3, T0(3) + 1.0), earth: wAt(/^earth/i, 3, T1(3) - 0.6),
    half: wAt(/^half/i, 4, T0(4) + 1.4), stop: wAt(/^stop/i, 4, T1(4) - 0.6),
    roof5: wAt(/^roof/i, 5, T0(5) + 1.5), inner: wAt(/^inner/i, 5, T0(5) + 2.0), rain: wAt(/^rain/i, 5, T0(5) + 2.8), core5: wAt(/^core/i, 5, T1(5) - 0.4),
    damp: wAt(/^damp/i, 6, T0(6) + 1.6), sealing: wAt(/^seal/i, 6, T1(6) - 1.0),
    sail: wAt(/^sail/i, 7, T1(7) - 0.4), low: wAt(/^low/i, 8, T0(8) + 0.8), overhang: wAt(/^overhang/i, 8, T1(8) - 1.2),
    ropes: wAt(/^rope/i, 9, T0(9) + 1.2), stone: wAt(/^stone/i, 9, T1(9) - 0.4),
    scarce: wAt(/^scarce/i, 10, T0(10) + 0.8), precious: wAt(/^precious/i, 10, T0(10) + 2.4), drift: wAt(/^driftwood/i, 10, T1(10) - 1.4),
    peat: wAt(/^peat/i, 11, T0(11) + 0.8), chimney: wAt(/^chimney/i, 11, T1(11) - 0.6),
    smoke: wAt(/^smoke/i, 12, T0(12) + 0.3), thatch12: wAt(/^thatch/i, 12, T0(12) + 1.6), dry: wAt(/^dry/i, 12, T1(12) - 1.4), insects: wAt(/^insect/i, 12, T1(12) - 0.7),
    mallow: wAt(/^marsh/i, 13, T0(13) + 1.4), fire13: wAt(/^fire/i, 13, T1(13) - 0.4),
    dark: wAt(/^dark/i, 14, T0(14) + 0.7), delicacy: wAt(/^delica/i, 14, T1(14) - 0.6),
    soot: wAt(/^soot/i, 15, T0(15) + 2.0), stripped: wAt(/^stripp/i, 15, T0(15) + 3.2), fert: wAt(/^fertili/i, 15, T0(15) + 4.8), replaced: wAt(/^replac/i, 15, T1(15) - 0.6),
    cows: wAt(/^cows/i, 16, T0(16) + 1.2), heat: wAt(/^heat/i, 16, T0(16) + 2.8),
    n19: wAt(/^(19|nineteen)\b/i, 17, T0(17) + 1.2), n1964: wAt(/^1964|^nineteen/i, 17, T1(17) - 1.0),
  });
  if (wn.n1964 <= wn.n19 + 0.3) wn.n1964 = T1(17) - 1.0;
  Hh(lbl('WILD WIND', BLU), Math.max(wn.wind0 - 0.1, 0.5), T0(1), 0, YA, 0.12);
  Hh(lbl('ALMOST NO TREES', ORG), wn.trees - 0.15, T0(1), 0, YB, 0.11);
  Hh(lbl('ONE THIN WALL', WRM), wn.ring - 0.1, T0(2), 0, YA, 0.12);
  Hh(lbl('DRAUGHTY!', ORG), wn.whistle - 0.1, T0(3), 0, YA, 0.13);
  Hh(lbl('ROOF GONE', ORG), wn.peels + 0.1, T0(3), 0, YB, 0.11);
  Hh(lbl('DOUBLE WALL', YEL), wn.two - 0.1, T0(4), 0, YA, 0.12);
  Hh(lbl('EARTH CORE', WRM), wn.earth - 0.1, T0(4), 0, YB, 0.11);
  Hh(lbl('≈ 1.5 M THICK', YEL), wn.half - 0.1, T0(5), 0, YA, 0.13);
  Hh(lbl('ROOF ON INNER WALL', YEL), wn.inner - 0.1, T0(6), 0, YA, 0.11);
  Hh(lbl('RAIN → CORE', BLU), wn.core5 - 0.25, T0(6), 0, YB, 0.11);
  Hh(lbl('SEALED', GRN), wn.sealing - 0.1, T0(7), 0, YA, 0.13);
  Hh(lbl('(REPORTEDLY)', WRM), wn.sealing + 0.2, T0(7), 0, YB, 0.09);
  Hh(lbl('LIKE A SAIL', ORG), wn.sail - 0.25, T0(8), 0, YA, 0.13);
  Hh(lbl('LOW + ROUNDED', YEL), wn.low - 0.1, T0(9), 0, YA, 0.12);
  Hh(lbl('NO OVERHANG', GRN), wn.overhang - 0.1, T0(9), 0, YB, 0.11);
  Hh(lbl('HEATHER ROPES', YEL), wn.ropes - 0.1, T0(10), 0, YA, 0.12);
  Hh(lbl('STONE WEIGHTS', WRM), wn.stone - 0.2, T0(10), 0, YB, 0.11);
  Hh(lbl('FEW PRECIOUS BEAMS', WRM), wn.precious - 0.1, T0(11), 0, YA, 0.11);
  Hh(lbl('DRIFTWOOD', YEL), wn.drift - 0.1, T0(11), 0, YB, 0.12);
  Hh(lbl('PEAT FIRE', ORG), wn.peat - 0.1, T0(12), 0, YA, 0.13);
  Hh(lbl('NO CHIMNEY', WRM), wn.chimney - 0.1, T0(12), 0, YB, 0.11);
  Hh(lbl('DRY THATCH', YEL), wn.dry - 0.1, T0(13), 0, YA, 0.12);
  Hh(lbl('NO BUGS', GRN), wn.insects - 0.1, T0(13), 0, YB, 0.11);
  const tTaste = Math.max(wn.dark + 0.9, wn.delicacy - 0.9);
  Hh(kit.bubble(scene, 'Peat-smoked!', [0, 0, 0], 1), wn.delicacy - 0.2, T0(15), -0.15, 0.62, 0.11);
  Hh(lbl('SOOTY THATCH', ORG), wn.soot - 0.1, T0(16), 0, YA, 0.12);
  Hh(lbl('= FERTILISER', GRN), wn.fert - 0.15, T0(16), 0, YB, 0.11);
  Hh(lbl('COWS AT ONE END', WRM), wn.cows - 0.1, T0(17), 0, YA, 0.11);
  Hh(lbl('BODY HEAT', ORG), wn.heat - 0.2, T0(17), 0, YB, 0.12);
  Hh(lbl('≈ 19 M LONG', YEL), wn.n19 - 0.1, T0(18), 0, YA, 0.13);
  Hh(lbl('LIVED IN TO 1964', WRM), wn.n1964 - 0.1, T0(18), 0, YB, 0.11);
  Hh(lbl('HEBRIDEAN BLACKHOUSE'), T0(18) + 0.3, END + 1, 0, 1.3, 0.09);
  Hh(lbl('Taigh-dubh · Isle of Lewis, Scotland', WRM), T0(18) + 0.8, T0(19), 0, 0.88, 0.07);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(19) + 0.6, END + 1, 0.55, -0.42, 0.1);

  // ---------------- timeline helpers ----------------
  const sunOff = { def: [120, 200, 140], south: [60, 200, -150], east: [200, 170, -40] };
  const focusSun = (x, y, z, o = sunOff.def) => { sun.target.position.set(x, y, z); sun.position.set(x + o[0], y + o[1], z + o[2]); sun.target.updateMatrixWorld(); };
  const T_DBL = T0(SN.dbl);
  const naiveK = t => prog(t, wn.ring - 0.3, 1.0, ease.out);
  const naiveRoofK = t => prog(t, wn.roof1 - 0.2, 0.5, ease.out);
  const tGale = wn.peels - 0.25;
  const skinK = t => prog(t, wn.two - 0.4, 1.4, ease.out);
  const coreK = t => prog(t, wn.earth - 0.5, 1.0, ease.inOut);
  const tallK = t => t < T0(SN.twist) ? 0 : prog(t, wn.roof5 - 0.1, 0.45, ease.out);
  const lowK = t => prog(t, wn.low - 0.15, 0.9, ease.back);
  const tallGone = t => 1 - prog(t, wn.low - 0.15, 0.7, ease.inOut);
  const sectionOn = t => t >= T_DBL && t < T0(SN.sail);
  const cutOn = t => (t >= T0(SN.fire) && t < T0(SN.smoke)) || (t >= T0(SN.gag1) && t < T0(SN.strip)) || (t >= T0(SN.cows) && t < T0(SN.last));
  const ropeK = (t, k) => prog(t, wn.ropes - 0.5 + k * 0.17, 0.4, ease.inOut);
  const weightK = (t, k) => prog(t, wn.stone - 0.9 + k * 0.12, 0.35, ease.in);
  const D10 = T0(SN.drift);
  const logT0 = k => wn.drift - 0.5 + k * 0.16, LOGDUR = 1.5;
  const thatchHide = t => t >= D10 + 0.15 && t < logT0(NCP - 1) + LOGDUR + 0.1;
  const thatchBack = t => prog(t, logT0(NCP - 1) + LOGDUR + 0.1, 0.45, ease.back);
  const sootK = t => prog(t, wn.thatch12 - 0.3, 5.5, ease.inOut);
  const stripX = t => lerp(-(LI + 0.8), LI + 0.8, prog(t, wn.stripped - 0.2, 2.0, ease.inOut));
  const stripStart = t => t >= wn.stripped - 0.2;
  const stripT = k => { const x = -LS + k * (2 * LS) / (NST - 1); return wn.stripped - 0.2 + 2.0 * clamp((x + LI + 0.8) / (2 * LI + 1.6)); };
  const STRIPDUR = 1.3;
  const sproutK = t => prog(t, wn.fert - 0.2, 1.6, ease.out);
  const ROOF_TOP = HI + RH;
  const smokeMode = t => {
    if (t < T0(SN.fire)) return null;
    if (cutOn(t)) return 'in';
    if (t >= T0(SN.drift) && t < T0(SN.fire)) return null;
    return 'out';
  };

  // ---------------- per-frame update ----------------
  on(t => {
    setGolden(prog(t, T0(SN.reveal) - 0.3, 1.4));
    scene.fog.near = 220; scene.fog.far = 1400;
    lTex.offset.set(t * 0.008, t * 0.015);
    foam.position.z = SEA_Z + 0.4 + 0.5 * Math.sin(t * 1.3);
    if (sectionOn(t)) focusSun(0, 0, 0, sunOff.south); else if (cutOn(t)) focusSun(0, 0, 0, sunOff.south); else if (t >= T0(SN.reveal)) focusSun(6, 0, -8); else focusSun(0, 0, 0);

    // ---- context ----
    const vis = t >= T0(SN.last);
    village.visible = vis;
    villagers.forEach((p, n) => { const a = t * 0.25 + n * 1.3; const [x, z] = [[-30, 14], [-8, -18], [32, 14], [14, -19], [-24, -16]][n]; p.position.set(x + 3 * Math.cos(a), Math.abs(Math.sin(t * 6 + n)) * 0.04, z + 1.2 * Math.sin(a)); p.rotation.y = -a - Math.PI / 2; });
    sheep.forEach(o => { o.hd.rotation.z = -0.5 + 0.3 * Math.sin(t * 1.4 + o.ph); });
    crofter.visible = t < T0(SN.ropes) || t >= T0(SN.last);
    crofter.position.x = -13.5 + 0.6 * Math.sin(t * 0.5); crofter.rotation.y = 0.4 * Math.sin(t * 0.5) + 1.2;
    creel.visible = true;

    // ---- naive house ----
    const nk = naiveK(t);
    naive.visible = t >= wn.ring - 0.35 && t < T_DBL;
    naiveWalls.scale.y = Math.max(0.01, nk);
    const nr = naiveRoofK(t);
    naiveRoof.visible = nr > 0.01 && t < tGale + 1.8;
    if (t < tGale) { naiveRoof.position.set(0, NH + (1 - nr) * 3 + 0.04 * Math.sin(t * 23) * prog(t, wn.whistle, 0.5), 0); naiveRoof.rotation.set(0.02 * Math.sin(t * 17) * prog(t, wn.whistle, 0.5), 0, 0); }
    else { const d = t - tGale; naiveRoof.position.set(0, NH + 3.2 * d + 1.5 * d * d, 5 * d * d + 1.2 * d); naiveRoof.rotation.set(1.6 * d * d + 0.4 * d, 0.3 * d, 0); }

    // ---- blackhouse walls ----
    const built = t >= T_DBL;
    hero.visible = built;
    const sk = skinK(t), ck = coreK(t);
    layers.forEach(L => { const k = L.kind === 'skin' ? sk : ck; L.m.scale.y = Math.max(0.01, k); L.m.visible = k > 0.01; });
    const sec = sectionOn(t), cut = cutOn(t);
    ['sN_E', 'sS_E', 'eE', 'cNE', 'cSE'].forEach(n => { parts[n].visible = !sec; });
    ['sS_W', 'sS_E', 'cSW', 'cSE'].forEach(n => { if (cut) parts[n].visible = false; else if (!sec || n.endsWith('W')) parts[n].visible = true; });
    planeX.constant = sec ? 0.02 : 1e4;
    tallRoof.castShadow = !sec;
    planeZ.constant = cut ? 0.0 : 1e4;
    earthMat.color.setHex(0xffffff).lerp(new THREE.Color(0x6e6a7a), 0.55 * prog(t, wn.damp - 0.6, 1.2));
    floor.visible = built;

    // ---- roofs ----
    const tk = tallK(t) * tallGone(t);
    tallRoof.visible = tk > 0.01 && t < T0(SN.ropes);
    tallRoof.scale.set(1, Math.max(0.01, tallGone(t)), 1);
    tallRoof.position.y = HI + (1 - tallK(t)) * 4;
    tallRoof.rotation.x = t >= T0(SN.sail) && t < wn.low ? 0.05 * Math.sin(t * 9) * prog(t, T0(SN.sail) + 0.3, 0.6) : 0;
    const lk = t < wn.low - 0.15 ? 0 : lowK(t);
    const hidden = thatchHide(t);
    const back = t >= logT0(NCP - 1) + LOGDUR + 0.1 && t < T0(SN.fire) ? thatchBack(t) : 1;
    roof.visible = lk > 0.01 && !hidden;
    roof.scale.set(1, Math.max(0.01, lk * back), 1);
    // soot and stripping
    const sootc = new THREE.Color(0xc29d5e).lerp(new THREE.Color(0x4a3c2e), sootK(t));
    thatchOld.color.copy(sootc);
    const stripping = stripStart(t) && t < T0(SN.last);
    planeS.constant = stripping ? -stripX(t) : 1e4;
    shellOld.visible = t < T0(SN.cows) || t < wn.stripped - 0.2;
    if (t >= T0(SN.cows)) shellOld.visible = false;
    shellNew.visible = t >= wn.stripped - 0.3;
    thatchNew.color.setHex(0xcfa862).multiplyScalar(1 + 0.25 * Math.sin(Math.PI * prog(t, wn.replaced - 0.2, 0.6, ease.linear)));
    // ropes + weights
    const ropeVis = t >= wn.ropes - 0.6 && !hidden;
    ropes.forEach((m, k) => { m.visible = ropeVis; const rk = t >= T0(SN.drift) ? 1 : ropeK(t, k); m.geometry.setDrawRange(0, Math.max(3, Math.floor(m.userData.n * rk / 3) * 3)); m.scale.y = 1; });
    weights.forEach(o => { const wk = t >= T0(SN.drift) ? 1 : weightK(t, o.k); o.w.visible = ropeVis && wk > 0.001; const h = o.w.userData.home; o.w.position.set(h.x, h.y + (1 - wk) * 2.5 + (t > wn.stone && t < wn.stone + 1.5 ? 0.04 * Math.abs(Math.sin((t - wn.stone) * 18)) * (1 - prog(t, wn.stone, 1.2)) : 0), h.z); });
    // frame + driftwood
    frame.visible = t >= D10 + 0.1;
    couples.forEach((g, k) => { const s = t >= T0(SN.fire) ? 1 : prog(t, logT0(k) + LOGDUR - 0.1, 0.3, ease.back); g.visible = s > 0.01; g.scale.setScalar(Math.max(0.01, s)); });
    ridge.visible = t >= logT0(NCP - 1) + LOGDUR - 0.1;
    logs.forEach((m, k) => {
      const a = LOG0(k), tk0 = logT0(k);
      m.visible = t >= D10 - 0.05 && t < tk0 + LOGDUR;
      if (!m.visible) return;
      if (t < tk0) { m.position.set(a.x + 0.1 * Math.sin(t * 2 + k), 0.12 + 0.06 * Math.sin(t * 3 + k), a.z + 0.3 * Math.sin(t * 1.5 + k)); m.rotation.set(0, 0.3 * k, Math.PI / 2); return; }
      const u = ease.inOut(clamp((t - tk0) / LOGDUR)), b = V3(couples[k].position.x, HI + 0.9, 0);
      m.position.set(lerp(a.x, b.x, u), lerp(a.y, b.y, u) + 9 * Math.sin(Math.PI * u), lerp(a.z, b.z, u)); m.rotation.set(u * 4, 0.3 * k, Math.PI / 2 * (1 - u));
    });
    // interior + fire
    interior.visible = t >= T0(SN.drift) + 0.1;
    const fl = 0.8 + 0.2 * Math.sin(t * 13) + 0.1 * Math.sin(t * 29);
    fireMat.emissiveIntensity = 0.7 + 0.4 * fl; glow.scale.set(1, 0.8 + 0.4 * fl, 1);
    fireLight.intensity = cut ? 6 * fl : 0;
    // cows
    cows.forEach((c, n) => {
      const inK = prog(t, wn.cows - 0.6 + n * 0.35, 2.0, ease.inOut);
      c.g.visible = t >= T0(SN.cows) - 0.05 && t < T0(SN.last);
      const A = V3(LI - 1.05, 0, n ? -0.7 : 0.75), B = V3(PART_X + 1.3 + n * 2.4, 0, n ? -0.7 : 0.75);
      c.g.position.copy(A.clone().lerp(B, inK));
      c.g.rotation.y = Math.PI;
      const walking = inK > 0.01 && inK < 0.99;
      c.legs.forEach((l, i) => { l.rotation.z = walking ? 0.35 * Math.sin(t * 9 + i * Math.PI / 2 * (i % 2 ? 1 : 3)) : 0; });
      c.hd.rotation.z = -0.15 + 0.12 * Math.sin(t * 1.7 + n);
    });
    heatRings.forEach((m, k) => {
      const ph = ((t - wn.heat + 0.4) * 0.6 + k / heatRings.length) % 1;
      m.visible = t >= wn.heat - 0.4 && t < T0(SN.last);
      const c = cows[k % 2].g.position;
      const s = 0.35 + ph * 1.0; m.scale.set(s, s * 0.8, s); m.position.set(c.x - 0.6 - ph * 3.0, 1.0, c.z * (1 - ph)); m.material.opacity = 0.6 * (1 - ph);
    });

    // ---- Gus (gag) ----
    let gOn = false;
    if (t >= T0(SN.gag1) && t < T0(SN.strip)) {
      gOn = true; fold(); stickPiv.visible = true;
      gus.position.copy(GG); gus.position.y = 0.01 + (t > wn.delicacy ? Math.abs(Math.sin((t - wn.delicacy) * 9)) * 0.06 : 0);
      gus.rotation.set(0, 0, 0);
      const toast = t < tTaste;
      // stick: held over the fire, then swung to the beak for a nibble
      const nib = prog(t, tTaste, 0.5, ease.inOut);
      const aimFire = V3(1.6, -0.08, 0.5).normalize(), aimBeak = V3(0.78, 0.5, 0.42).normalize();
      const d = aimFire.clone().lerp(aimBeak, nib).normalize();
      stickPiv.quaternion.setFromUnitVectors(V3(1, 0, 0), d);
      stickIn.position.x = -0.6 * nib + (toast ? 0.05 * Math.sin(t * 3) : 0);
      stickIn.rotation.x = toast ? t * 2.2 : 0;
      mallowMat.color.setHex(0xfbf7ee).lerp(new THREE.Color(0x5a3a22), prog(t, T0(SN.gag1) + 1.2, wn.dark - T0(SN.gag1) - 0.9));
      mallow.scale.set(1, 1, 1);
      if (t > tTaste + 0.5) mallow.scale.setScalar(Math.max(0.55, 1 - 0.45 * prog(t, tTaste + 0.5, 0.6)));
      head.rotation.set(0, toast ? -0.15 + 0.1 * Math.sin(t * 2) : -0.35, toast ? -0.35 : -0.1 + 0.12 * Math.sin(t * 10) * prog(t, tTaste + 0.4, 0.3));
      if (t > wn.delicacy) { wings.forEach(c => c.scale.set(1, 1, 1)); wings.forEach(c => { c.rotation.x = c.userData.side * (0.9 + 0.25 * Math.sin(t * 10)); }); }
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true;
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      stickPiv.visible = false;
      gus.position.copy(GEND).add(V3(-0.8 * (1 - landK), 0.2 * Math.sin(landK * Math.PI), 0.5 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.01 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const fA = t => lerp(1.22, 1.38, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [Math.cos(a), Math.sin(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');

  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.16 }));
  dir.post.push((t, cam) => { const end = t >= T0(SN.follow) ? 0.5 : 1, hk = t < T0(1) ? 2.2 : 1.3; cam.rotateY(end * hk * (0.012 * Math.sin(t * 4.7) + 0.005 * Math.sin(t * 11.3))); cam.rotateX(end * hk * (0.01 * Math.sin(t * 5.9 + 1) + 0.003 * Math.sin(t * 13.1))); if (t < T0(1)) { cam.rotateZ(0.1 * Math.sin(t * 2.6)); cam.rotateY(0.22 * Math.sin(t * 4.3)); cam.rotateX(0.05 * Math.sin(t * 4.1)); } cam.updateMatrixWorld(); });
  // wind streaks, rain, smoke, bugs, strips (need the camera for the hook streaks)
  dir.post.push((t, cam) => {
    // streak mode
    let sm = null;
    if (t < T0(1)) sm = 'hook';
    else if (t >= wn.whistle - 0.4 && t < T_DBL) sm = 'gaps';
    else if (t >= T0(SN.thick) + 0.3 && t < T0(SN.twist)) sm = 'block';
    else if (t >= wn.damp - 0.6 && t < T0(SN.sail)) sm = 'block';
    else if (t >= T0(SN.sail) && t < wn.low) sm = 'sail';
    else if (t >= wn.low && t < T0(SN.ropes)) sm = 'over';
    streakIM.visible = !!sm;
    if (sm) streaks.forEach((o, n) => {
      const p = (o.ph + t * (sm === 'hook' ? 0.9 : 0.45) * o.v) % 1;
      let x, y, z, rx = 0, sc = Math.min(clamp(p / 0.08), clamp((1 - p) / 0.08));
      if (sm === 'hook') { const c = cam.position; x = c.x + (o.a - 0.5) * 22; y = 0.3 + o.b * 5.5; z = c.z + lerp(-14, 14, p) + (o.c - 0.5) * 6; }
      else if (sm === 'gaps') { x = -LI + o.a * 2 * LI; y = 0.25 + o.b * 1.4; z = lerp(-9, 9, p); }
      else if (sm === 'block') { x = (sectionOn(t) ? -LI : -LI) + o.a * (sectionOn(t) ? LI : 2 * LI); y = 0.2 + o.b * 1.4; z = lerp(-11, -(WI + WT) - 0.1, p); sc = Math.min(sc, clamp((1 - p) / 0.25)); }
      else if (sm === 'sail') { x = -LI + o.a * 2 * LI; const zz = lerp(-12, 0, p); const hw = RW * (1 - (Math.max(0, HI + 3.3 * (1 - Math.abs(zz) / RW)) - HI) / 3.3); y = HI + 0.2 + o.b * 3.0; const zs = -RW * (1 - (y - HI) / 3.3); z = Math.min(zz, zs - 0.05); sc = Math.min(sc, clamp((zs - zz) / 1.5 + 0.2)); }
      else { x = -LI - 1 + o.a * (2 * LI + 2); z = lerp(-9, 9, p); const k = clamp(1 - (z / (RW + 1.2)) ** 2); y = HO + 0.15 + o.b * 1.2 + (RH + 0.3) * Math.sqrt(k) * (z > -RW - 1.2 && z < RW + 1.2 ? 1 : 0); const dz = 0.05, z2 = z + dz, k2 = clamp(1 - (z2 / (RW + 1.2)) ** 2); rx = -Math.atan2((RH + 0.3) * (Math.sqrt(k2) - Math.sqrt(k)) * (Math.abs(z) < RW + 1.2 ? 1 : 0), dz); }
      _o.position.set(x, y, z); _o.rotation.set(rx, 0, 0); _o.scale.set(1, 1, Math.max(0.02, sc)); _o.updateMatrix(); streakIM.setMatrixAt(n, _o.matrix);
    });
    streakIM.instanceMatrix.needsUpdate = true;

    // rain onto the (tall) roof, running into the core (section view, S5-S6)
    const rainOn = t >= wn.rain - 0.5 && t < T0(SN.sail);
    rainIM.visible = rainOn;
    if (rainOn) drops.forEach((d, n) => {
      const p = (d.ph + (t - wn.rain) * 0.42 * d.v) % 1;
      const s = Math.sign(d.z) || 1, z0 = d.z * RW * 0.7, ap = 3.3;
      const roofY = z => HI + ap * (1 - Math.abs(z) / RW);
      let x = d.x, y, z;
      if (p < 0.35) { z = z0; y = lerp(HI + 6.5, roofY(z0), p / 0.35); }
      else if (p < 0.7) { const u = (p - 0.35) / 0.35; z = lerp(z0, s * RW, u); y = roofY(z); }
      else { const u = (p - 0.7) / 0.3; z = s * lerp(RW + 0.1, WI + TS + TC / 2, Math.min(1, u * 3)); y = lerp(HI, 0.4, u); }
      _o.position.set(x, y, z); _o.rotation.set(0, 0, 0); _o.scale.setScalar(p > 0.93 ? (1 - p) / 0.07 : 1); _o.updateMatrix(); rainIM.setMatrixAt(n, _o.matrix);
    });
    if (rainOn) rainIM.instanceMatrix.needsUpdate = true;

    // smoke wisps
    const sm2 = smokeMode(t);
    smokeIM.visible = !!sm2;
    if (sm2) puffs.forEach((o, n) => {
      const L = 3.2, p = (o.ph + t / L * o.v) % 1;
      let x, y, z, s;
      if (sm2 === 'in') {
        const spread = ease.out(p);
        x = FX + (o.a - 0.5) * 3.2 * spread; z = (o.b - 0.2) * 1.8 * spread; y = 0.3 + (HI + RH - 0.6) * ease.out(p);
        s = (0.08 + 0.3 * p) * Math.min(1, (1 - p) / 0.2);
        if (t >= T0(SN.gag1) && t < T0(SN.strip) && n % 4 === 0) { const q = p; x = GG.x + 0.75 + (o.a - 0.5) * 0.25; z = GG.z - 0.05 + (o.b - 0.5) * 0.25; y = 0.25 + 0.9 * q; s = (0.06 + 0.16 * q) * Math.min(1, (1 - q) / 0.2); }
      } else {
        const vk = village.visible && n % 3 === 0;
        if (vk) { const vt = villageTops[n % villageTops.length]; x = vt.x + (o.a - 0.5) * 6; z = vt.z + (o.b - 0.5) * 2; y = vt.y + 2.0 * p; s = (0.3 + 0.7 * p) * Math.min(1, (1 - p) / 0.25, p / 0.1); }
        else {
          const ex = -LI - 0.2 + o.a * (2 * LI + 0.4), th = (o.b - 0.5) * 2.4; const rp = roofPt(ex, th, 0);
          x = rp.x + 0.6 * p; z = rp.z + 1.4 * p; y = rp.y + 1.8 * ease.out(p); s = (0.4 + 0.9 * p) * Math.min(1, (1 - p) / 0.25, p / 0.1);
          if (t < wn.smoke - 0.2 && t >= T0(SN.smoke)) s *= prog(t, T0(SN.smoke), 0.4);
        }
      }
      _o.position.set(x, y, z); _o.rotation.set(0, 0, 0); _o.scale.set(s, s * 0.75, s); _o.updateMatrix(); smokeIM.setMatrixAt(n, _o.matrix);
    });
    if (sm2) smokeIM.instanceMatrix.needsUpdate = true;

    // bugs fleeing the smoky thatch
    bugs.forEach((b, n) => {
      const ta = wn.insects - 1.2 + n * 0.08, u = t - ta;
      b.m.visible = t >= T0(SN.smoke) && t < T0(SN.gag1) && u > -1.5;
      if (!b.m.visible) return;
      const p0 = roofPt(b.x, b.th, 0.1);
      if (u < 0) { b.m.position.copy(p0).add(V3(0.15 * Math.sin(t * 20 + n), 0.15 * Math.sin(t * 17 + n), 0.1 * Math.cos(t * 23 + n))); return; }
      b.m.position.copy(p0).addScaledVector(b.dir, 4 * u + 3 * u * u).add(V3(0, 0.1 * Math.sin(t * 25 + n), 0));
    });

    // fertiliser strips: lift from the roof as the strip line passes, fly to the lazybeds, lie flat
    strips.forEach((m, k) => {
      const ta = stripT(k), u = (t - ta) / STRIPDUR;
      m.visible = t >= ta && t < T0(SN.last) && (t < T0(SN.cows));
      manure[k].visible = t >= ta + STRIPDUR - 0.05 && t < T0(SN.last) + 99 && t >= T0(SN.strip);
      if (manure[k].visible) { const L = stripLand(k); manure[k].position.set(L.x, 0.25, L.z); manure[k].scale.set(1, 1, 1); }
      if (!m.visible) return;
      const A = V3(-LS + k * (2 * LS) / (NST - 1), HI, 0), B = stripLand(k), q = ease.inOut(clamp(u));
      if (u >= 1) { m.visible = false; return; }
      m.position.set(lerp(A.x, B.x, q), lerp(A.y, B.y + 0.3, q) + 6 * Math.sin(Math.PI * q), lerp(A.z, B.z, q));
      m.rotation.set(0, 0, Math.PI / 2); m.rotateX(q * 2.5); m.scale.set(lerp(1, 0.6, q), lerp(1, 0.6, q), lerp(RH / RW, 0.2, q));
    });
    // sprouts grow on the beds
    { const k = sproutK(t); sproutIM.visible = k > 0.01; sproutIM.scale.set(1, Math.max(0.01, k), 1); }
  });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));

  const hookPos = cat([[-62, 1.0, 46], [-46, 1.05, 34], [-31, 1.15, 22], [-19, 1.5, 12], [-10, 2.4, 3], [-4, 3.2, -6]]);
  const hookLook = cat([[-46, 1.2, 33], [-31, 1.4, 21], [-18, 1.4, 10], [-8, 1.3, -1], [2, 1.0, -12], [8, 0.6, -28]]);
  const ropePos = cat([[-7, 6.6, -6.5], [-2, 6.2, -6.0], [3, 5.8, -5.6]]);
  const lastPos = cat([[-15, 1.1, -7.5], [-6, 3.5, -11], [4, 7, -13], [12, 9.5, -10]]);
  dir
    // S0 hook: skim low over the windy moor toward the shore
    .follow(T0(0), (t, u) => { const k = ease.cruise(u), L = hookLook.getPoint(k); L.y -= 10 * (1 - ease.smooth(clamp((k - 0.35) / 0.4))); return { pos: hookPos.getPoint(k).toArray(), look: L.toArray() }; }, { fov: 74 })
    // S1 the thin stone ring + tall roof go up (orbit from the south-east)
    .follow(T0(1), (t, u) => { const k = ease.cruise(u), a = lerp(-0.95, -0.55, k), R = lerp(17, 14, k); return { pos: [Math.sin(a) * R, lerp(4.2, 3.4, k), -Math.cos(a) * R], look: [0, lerp(1.6, 2.2, k), 0] }; }, { fov: 62 })
    // S2 low by the wall: wind pours through, the gale takes the roof
    .follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-9.5, -6.5, k), lerp(1.0, 2.2, k), lerp(-8.5, -9.5, k)], look: [lerp(-4, -1, k), lerp(1.2, 3.6, k), lerp(-1.5, 1.5, k)] }; }, { fov: 64 })
    // S3 section through the house: the double wall rises
    .follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(6.2, 5.0, k), lerp(3.6, 2.8, k), lerp(-3.0, -1.2, k)], look: [-0.5, lerp(0.7, 1.0, k), 0] }; }, { fov: 64 })
    // S4 close on the south wall section: measuring the thickness, wind stops dead
    .follow(T0(4), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(2.6, 1.8, k), lerp(2.9, 2.5, k), lerp(-5.6, -4.3, k)], look: [-0.4, 1.3, -(WI + WT / 2)] }; }, { fov: 60 })
    // S5-S6 head-on section: tall roof lands on the inner wall, rain runs into the core
    .follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(7.2, 5.4, k), lerp(3.2, 2.5, k), lerp(1.2, -1.0, k)], look: [0, lerp(2.4, 1.7, k), 0] }; }, { fov: 66 })
    // S7-S8 outside, low from the south-west: the roof as a sail, then squashed low and round
    .follow(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-18, -5, k), lerp(1.2, 2.8, k), lerp(-11, -9.5, k)], look: [lerp(-2, 2, k), lerp(3.2, 2.0, k), 0] }; }, { fov: 62 })
    // S9 skim over the roof as ropes drape and stones drop
    .follow(T0(9), (t, u) => { const k = ease.cruise(u); const p = ropePos.getPoint(k); return { pos: p.toArray(), look: [p.x + 2.5, HI + 0.8, -0.5] }; }, { fov: 60 })
    // S10 from the beach: driftwood lifts out of the surf and flies to the frame
    .follow(T0(10), (t, u) => { const k = ease.cruise(u); const kk = prog(t, wn.drift - 0.4, 2.2, ease.inOut); return { pos: [lerp(2.2, 7, kk) + 0.6 * u, lerp(1.0, 6.0, kk), lerp(SEA_Z + 4.6, -14, kk) + 0.8 * u], look: [lerp(-1, 0, kk), lerp(0.7, HI + 0.6, kk), lerp(SEA_Z - 0.5, 0, kk)] }; }, { fov: 60 })
    // S11 cutaway: the peat fire in the middle of the floor
    .follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(FX - 1.5, FX + 0.6, k), lerp(1.5, 1.2, k), lerp(-6.2, -5.2, k)], look: [FX, lerp(0.6, 1.4, k), 0] }; }, { fov: 58 })
    // S12 outside: smoke seeps up through the whole thatch
    .follow(T0(12), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-8.5, -3.5, k), lerp(5.0, 5.8, k), lerp(-7.6, -7.0, k)], look: [lerp(-3, 1, k), 3.4, 0] }; }, { fov: 60 })
    // S13-S14 Gus toasts a marshmallow by the hearth
    .follow(T0(13), (t, u) => { const k = ease.cruise(u); return { pos: [GG.x + lerp(1.0, 0.35, k), lerp(0.85, 0.7, k), lerp(-3.7, -3.0, k)], look: [GG.x + 0.5, lerp(0.38, 0.42, k), GG.z] }; }, { fov: 38 })
    // S15 thatch stripped and spread on the lazybeds (from the north-east)
    .follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(12, 4, k), lerp(6, 4.5, k), lerp(15, 12.5, k)], look: [lerp(0, -2, k), lerp(1.6, 1.4, k), lerp(3.5, 7, k)] }; }, { fov: 64 })
    // S16 cutaway: cows walk into the byre end
    .follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(10, 3.5, k), lerp(1.6, 1.2, k), lerp(-7.5, -5.2, k)], look: [lerp(6.5, 2.5, k), 0.8, 0] }; }, { fov: 60 })
    // S17 rise along the whole house
    .follow(T0(17), (t, u) => { const k = ease.cruise(u); return { pos: lastPos.getPoint(k).toArray(), look: [lerp(-6, 2, k), lerp(1.8, 2.0, k), 0] }; }, { fov: 62 })
    // S18 golden sweep over the village and the shore
    .follow(T0(18), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-24, 4, k), lerp(10, 8, k), lerp(-26, -24, k)], look: [lerp(-6, 4, k), 2, lerp(2, 4, k)] }; }, { fov: 62 })
    // S19 Gus on the dyke, camera gliding alongside
    .follow(T0(19), (t, u) => {
      const d = lerp(3.65, 3.3, clamp((t - T0(19)) / (END - T0(19)))), cy = GEND.y + 0.94;
      const [dx, dz] = camDirF(t);
      return { pos: [GEND.x + dx * d, cy, GEND.z + dz * d], look: [GEND.x, cy, GEND.z] };
    }, { fov: 34 });

  dir.punch([wn.trees, wn.ring, tGale + 0.2, wn.two, wn.half, wn.inner, wn.sealing, wn.sail, wn.low, wn.stone, wn.drift, wn.chimney, wn.dry, wn.delicacy, wn.fert, wn.heat, wn.n19, wn.n1964, T0(18) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: tGale, type: 'whoosh' }, { t: wn.roof5 + 0.35, type: 'thud' }, { t: wn.stone, type: 'thud' }, { t: wn.half, type: 'ding' }, { t: wn.delicacy, type: 'ding' }, { t: wn.n19, type: 'ding' }, { t: T0(18) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const blocked = (p, t) => {
    if (p.y < 0.3) return 'ground';
    for (const b of occB.concat(village.visible ? vOcc : [])) if (p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5]) return 'box';
    if (hero.visible) {
      const sec = sectionOn(t), cut = cutOn(t);
      const x1 = sec ? 0.3 : LI + WT + 0.3, z0 = cut ? -WI + 0.2 : -(WI + WT + 0.3);
      if (p.x > -(LI + WT + 0.3) && p.x < x1 && p.z > z0 && p.z < WI + WT + 0.3 && p.y < HI + RH + 0.5) return 'house';
    }
    if (naive.visible && Math.abs(p.x) < LI + 1.4 && Math.abs(p.z) < WI + 1.4 && p.y < NH + 3.6) return 'naive';
    if (gus.visible && p.distanceTo(gus.position) < 0.5) return 'gus';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`hebridean-blackhouse: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`hebridean-blackhouse: camera check done, ${nBlk} blocked samples`);
  // Gus ending framing measure (portrait 9:16)
  {
    const body = gus.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.5);
    const headM = head.children.find(c => c.geometry && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.27);
    const legs = gus.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry');
    const aspect = 9 / 16, ext = m => { const pos = m.geometry.attributes.position, v = V3(0, 0, 0); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { x0, x1, y0, y1 }; };
    for (const t of [T0(SN.follow) + 0.8, (T0(SN.follow) + END) / 2, END - 0.04]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf = camera.fov, la = camera.aspect; camera.aspect = aspect; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / aspect)); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
      const b = ext(body), h = ext(headM), l = legs.map(ext);
      const pct = y => ((1 - y) / 2 * 100).toFixed(1);
      const toCam = V3(camera.position.x - gus.position.x, 0, camera.position.z - gus.position.z).normalize(), fwd = V3(1, 0, 0).applyEuler(gus.rotation);
      console.error(`hebridean-blackhouse: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
