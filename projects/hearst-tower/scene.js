// Hearst Tower — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x = east, z = south, 1 unit = 1 m. Eighth Avenue runs north-south at x = 36..60;
// W 57th St is z = -48..-36, W 56th St is z = 36..48. The 1928 base fills x,z in [-30, 30].
// A construction yard (steel pile + furnace) sits across 56th St; Central Park starts north of 59th St.
import { withFollow, path, instBoxes, cab, diagridSegs, beam, statue, cloud } from './lib.js';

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

  // ---------------- dimensions ----------------
  const HB = 24, WI = 28.5;                 // base height, inner half-size of the old walls
  const HX = 22, HZ = 17, Y0 = 30, TOP = 178, RH = 16, ROWS = 9;   // tower half sizes, body start, roof, diagrid row (4 floors)
  const ASPH = 0x5f6368, WALK = 0xd6d2ca;

  // ---------------- ground, streets ----------------
  const pl = (parent, x0, z0, x1, z1, y, c) => kit.plane(parent, [x1 - x0, z1 - z0], c, [(x0 + x1) / 2, y, (z0 + z1) / 2]);
  pl(scene, -1200, -1200, -WI, 1200, 0.02, WALK); pl(scene, WI, -1200, 1200, 1200, 0.02, WALK);
  pl(scene, -WI, -1200, WI, -WI, 0.02, WALK); pl(scene, -WI, WI, WI, 1200, 0.02, WALK);
  const AVES = [-472, -212, 48, 308, 568].map(c => [c - 12, c + 12]);
  const STREETS = []; for (let k = -10; k <= 8; k++) { const c = k >= 0 ? 42 + 84 * k : -42 + 84 * (k + 1); STREETS.push([c - 6, c + 6]); }
  // centres ... -126 (58th), -42 (57th), 42 (56th), 126 (55th) ...
  for (const [a, b] of AVES) { pl(scene, a, -1200, b, 1200, 0.05, ASPH); pl(scene, (a + b) / 2 - 0.2, -1200, (a + b) / 2 + 0.2, 1200, 0.07, 0xf2c14e); }
  for (const [a, b] of STREETS) pl(scene, -1200, a, 1200, b, 0.05, ASPH);
  const dashes = [];
  for (const x of [42, 54]) for (let z = -1100; z < 1100; z += 9) dashes.push({ p: [x, 0.08, z], s: [0.25, 0.02, 4] });
  for (const z of [-42, 42]) for (let x = -1100; x < 1100; x += 9) dashes.push({ p: [x, 0.08, z], s: [4, 0.02, 0.25] });
  instBoxes(scene, kit.mat(0xffffff), dashes, false);
  // crosswalks at 8th Ave & 56th / 57th
  const zebra = [];
  for (const zc of [-31, 31]) for (let k = 0; k < 10; k++) zebra.push({ p: [37.5 + k * 2.4, 0.09, zc + (zc < 0 ? -3 : 3)], s: [1.2, 0.02, 4.5] });
  for (const xc of [33, 63]) for (const zc of [-42, 42]) for (let k = 0; k < 5; k++) zebra.push({ p: [xc, 0.09, zc - 4.8 + k * 2.4], s: [4.5, 0.02, 1.2] });
  instBoxes(scene, kit.mat(0xffffff), zebra, false);

  // Central Park (north of 59th St, east of 8th Ave) + Columbus Circle
  pl(scene, 66, -1200, 1200, -216, 0.06, P.grass);
  const rT = rng(59);
  for (let n = 0; n < 220; n++) kit.tree(scene, [70 + rT() * 520, 0, -224 - rT() * 640], 1.6 + rT() * 1.2);
  const cc = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 0.3, 32), kit.mat(0xd0cbc0)); cc.position.set(48, 0.1, -210); cc.receiveShadow = true; scene.add(cc);
  const ccCol = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.5, 22, 12), kit.mat(0xe8e2d6)); ccCol.position.set(48, 11, -210); ccCol.castShadow = true; scene.add(ccCol);
  kit.person(scene, [48, 22, -210], 1.6);

  // ---------------- filler Manhattan ----------------
  const cityA = [], cityB = [], cityG = [], rC = rng(1928);
  const xs = [-700, ...AVES.flat(), 700], zs = [-1000, ...STREETS.flat(), 820];
  const skip = (x0, z0, x1, z1) => {
    const hit = (a, b, c, d) => x0 < c && x1 > a && z0 < d && z1 > b;
    return hit(-34, -36, 36, 36) || hit(-34, 48, 36, 120) || hit(60, -1200, 1200, -210);
  };
  for (let i = 0; i < xs.length - 1; i += 2) for (let j = 0; j < zs.length - 1; j += 2) {
    const bx0 = xs[i] + 6, bx1 = xs[i + 1] - 6, bz0 = zs[j] + 5, bz1 = zs[j + 1] - 5;
    if (bx1 - bx0 < 10 || bz1 - bz0 < 10) continue;
    const rows = bz1 - bz0 > 40 ? 2 : 1;
    for (let rr = 0; rr < rows; rr++) {
      const z0 = bz0 + (bz1 - bz0) * rr / rows, z1 = bz0 + (bz1 - bz0) * (rr + 1) / rows;
      for (let x = bx0; x < bx1 - 6;) {
        const w = Math.min(bx1 - x, 14 + rC() * 20), cx = x + w / 2, cz = (z0 + z1) / 2, d = z1 - z0 - 1;
        x += w + 1;
        if (skip(cx - w / 2, z0, cx + w / 2, z1)) continue;
        const dist = Math.hypot(cx, cz);
        let h = 14 + Math.pow(rC(), 1.7) * 150;
        if (dist < 300) h = Math.min(h, 18 + rC() * 24);
        (rC() > 0.5 ? cityA : cityB).push({ p: [cx, h / 2, cz], s: [w - 1, h, d] });
        if (h > 16) for (let y = 4; y < h - 2; y += 4) cityG.push({ p: [cx, y, cz], s: [w - 0.6, 1.4, d + 0.4] });
      }
    }
  }
  const cityMeshes = [instBoxes(scene, kit.mat(0xd2c8b8), cityA), instBoxes(scene, kit.mat(0xb7bcc3), cityB), instBoxes(scene, kit.mat(0x6f8ea8, { roughness: 0.35 }), cityG, false)];

  // ---------------- the 1928 base (Joseph Urban) ----------------
  const stone = kit.mat(0xe2d3b4, { unique: true });
  const stoneD = kit.mat(0xcdbb98, { unique: true });
  const winM = kit.mat(0x3e5468, { unique: true, roughness: 0.3 });
  const baseG = new THREE.Group(); scene.add(baseG);
  const SB = (s, p, m = stone) => kit.box(baseG, s, 0, p, { material: m });
  SB([1.5, HB, 60], [29.25, 0, 0]); SB([1.5, HB, 60], [-29.25, 0, 0]);
  SB([57, HB, 1.5], [0, 0, 29.25]); SB([57, HB, 1.5], [0, 0, -29.25]);
  // faces: (outward normal axis, sign)
  const faces = [{ ax: 'x', s: 1 }, { ax: 'z', s: -1 }, { ax: 'z', s: 1 }, { ax: 'x', s: -1 }];
  const statues = [];
  faces.forEach(({ ax, s }, fi) => {
    const P3 = (u, y, o, size) => ax === 'x' ? { p: [s * (30 + o), y, u], sz: [size[2], size[1], size[0]] } : { p: [u, y, s * (30 + o)], sz: size };
    const put = (u, y, o, size, m) => { const q = P3(u, y, o, size); return SB(q.sz, q.p, m); };
    put(0, 0, 0.3, [61.2, 4.5, 0.6], stoneD);                   // rusticated ground floor band
    put(0, HB - 1.6, 0.45, [61.8, 1.6, 0.9], stoneD);           // cornice
    put(0, HB, 0, [60, 1.2, 0.8], stone);                       // parapet
    if (fi === 3) return;                                       // west side is a party wall
    for (let k = 0; k < 8; k++) {
      const u = -26.25 + k * 7.5;
      put(u, 4.5, 0.4, [1.5, HB - 6.1, 0.8]);                   // pier
      if (k < 7) put(u + 3.75, 6, 0.08, [5.2, 15.5, 0.2], winM); // tall window
    }
    // statues on the four middle piers, on corbels
    for (const k of [2, 3, 4, 5]) {
      const u = -26.25 + k * 7.5, q = P3(u, 11.5, 1.0, [1, 1, 1]);
      put(u, 11, 0.9, [2.2, 0.6, 1.2], stoneD);
      const st = statue(kit, baseG, q.p, stone); st.rotation.y = ax === 'x' ? (s > 0 ? Math.PI / 2 : -Math.PI / 2) : (s > 0 ? 0 : Math.PI);
      statues.push(st);
    }
    if (fi === 0) put(0, 0, 0.35, [8, 9, 0.3], 0x2a2f36 && winM); // main entrance on 8th Ave
  });

  // old interior: floors with desks (scooped out later)
  const oldFloors = [];
  const rD = rng(6);
  for (let f = 1; f <= 6; f++) {
    const g = new THREE.Group(); g.position.y = f * 4; scene.add(g);
    kit.box(g, [57, 0.5, 57], f === 6 ? 0xb9b2a5 : 0xcfc8ba, [0, -0.5, 0]);
    if (f === 6) { kit.box(g, [14, 4, 10], 0xcfc8ba, [-8, 0, 6]); kit.box(g, [4, 6, 4], 0xa8a196, [12, 0, -10]); }
    else for (let n = 0; n < 10; n++) kit.box(g, [3 + rD() * 3, 1.0, 1.6], [0x9b8f7e, 0x7d8a96, 0xa9a090][n % 3], [-22 + rD() * 44, 0, -22 + rD() * 44]);
    oldFloors.push(g);
  }

  // lobby floor (hidden for the basement x-ray), basement pit + rainwater tank
  const lobby = pl(scene, -WI, -WI, WI, WI, 0.04, 0xeae5dc);
  const pitM = kit.mat(0xa9a59d);
  kit.box(scene, [57, 0.5, 57], 0, [0, -14.5, 0], { material: pitM });
  for (const [s, p] of [[[0.5, 14, 57], [-WI, -14, 0]], [[0.5, 14, 57], [WI, -14, 0]], [[57, 14, 0.5], [0, -14, -WI]], [[57, 14, 0.5], [0, -14, WI]]]) kit.box(scene, s, 0, p, { material: pitM });
  const TK = [14, -14, 10];
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 10, 24, 1, true), kit.mat(0xdfe6ea, { unique: true, transparent: true, opacity: 0.45, side: THREE.DoubleSide }));
  tank.material.side = THREE.DoubleSide; tank.position.set(TK[0], TK[1] + 5, TK[2]); scene.add(tank);
  const tankRim = kit.box(scene, [14.4, 0.4, 14.4], 0x8e959c, [TK[0], TK[1] + 10, TK[2]]);
  const tankWater = new THREE.Mesh(new THREE.CylinderGeometry(6.7, 6.7, 1, 24), kit.mat(0x3d8fd0, { unique: true, emissive: 0x1a5f9a, emissiveIntensity: 0.4 }));
  tankWater.position.set(TK[0], TK[1], TK[2]); scene.add(tankWater);
  const lblTank = kit.label(scene, '14,000 GALLONS', [TK[0] - 6, 6, TK[2]], 4.2); lblTank.visible = false;

  // ---------------- naive glass box ----------------
  const nbM = kit.mat(0x9cc2de, { unique: true, roughness: 0.25, metalness: 0.2 });
  const nbox = new THREE.Group(); scene.add(nbox);
  kit.box(nbox, [54, 150, 54], 0, [0, 0, 0], { material: nbM });
  const nbl = []; for (let y = 4; y < 150; y += 4) nbl.push({ p: [0, y, 0], s: [54.4, 0.5, 54.4] });
  instBoxes(nbox, kit.mat(0xeef1f3), nbl, false);
  nbox.visible = false;
  // cracks + falling chunks at the SE corner
  const cracks = new THREE.Group(); scene.add(cracks); cracks.visible = false;
  const crackM = kit.mat(0x2a1d15);
  const crackLines = [[[31.0, 23.5, 27], [31.0, 21, 24.5], [31.0, 19.6, 25.6], [31.0, 17, 22]], [[31.0, 23.2, 18], [31.0, 21.5, 19.5], [31.0, 19, 17.5]],
    [[27, 23.5, 31.0], [24.5, 21.2, 31.0], [25.4, 19, 31.0], [22.5, 16.5, 31.0]], [[17, 23.4, 31.0], [18.6, 21, 31.0], [16.8, 18.6, 31.0]]];
  const crackRods = [];
  crackLines.forEach(L => { for (let k = 0; k < L.length - 1; k++) crackRods.push(kit.rod(cracks, L[k], L[k + 1], 0.26, 0, { material: crackM })); });
  const chunks = []; const rK = rng(3);
  for (let n = 0; n < 10; n++) chunks.push({ m: kit.box(scene, [0.7 + rK(), 0.5 + rK() * 0.6, 0.7 + rK()], 0xd9c9a8, [0, 0, 0], { center: true }), x: 30.5 + rK() * 1.2, z: 16 + rK() * 14, ph: rK() * 0.6 });
  chunks.forEach(c => (c.m.visible = false));

  // ---------------- ghost tower that never came (1928) ----------------
  const ghostM = kit.mat(0xd9b98a, { unique: true, transparent: true, opacity: 0.5 });
  ghostM.depthWrite = false;
  const ghost = new THREE.Group(); scene.add(ghost);
  const tiers = [[52, 50, HB], [40, 40, HB + 50], [28, 30, HB + 90], [14, 18, HB + 120]].map(([w, h, y]) => {
    const m = kit.box(ghost, [w, h, w], 0, [0, 0, 0], { material: ghostM }); m.geometry.translate(0, h / 2, 0); m.position.set(0, y, 0); m.castShadow = false; return m;
  });
  const spire = kit.rod(ghost, [0, HB + 138, 0], [0, HB + 165, 0], 0.8, 0, { material: ghostM });
  ghost.visible = false;
  const lbl1928 = kit.label(scene, '1928', [0, 150, 0], 16); lbl1928.visible = false;

  // ---------------- protest: landmark ----------------
  const protest = [];
  const rPr = rng(88);
  for (let n = 0; n < 28; n++) {
    const p = kit.person(scene, [31.6 + rPr() * 3.6, 0, -20 + rPr() * 40]);
    let sign = null;
    if (n % 3 === 0) { sign = new THREE.Group(); p.add(sign); kit.box(sign, [0.08, 1.4, 0.08], 0x7a5a3a, [0, 1.2, 0]); kit.box(sign, [0.1, 0.9, 1.3], [0xffffff, 0xf2c14e, 0xe86a5c][n % 3], [0, 2.4, 0]); }
    p.visible = false; protest.push({ p, sign, ph: rPr() * 6 });
  }
  const bubHands = kit.bubble(scene, 'Hands off!', [33.4, 3.6, 7], 2.4); bubHands.visible = false;
  const bubSave = kit.bubble(scene, 'Save it!', [33.4, 3.6, -12], 2.4); bubSave.visible = false;
  const lblLandmark = kit.label(scene, 'CITY LANDMARK', [31, 28.5, -2], 4.2, { color: '#ffd84a' }); lblLandmark.visible = false;

  // ---------------- the tower ----------------
  const tower = new THREE.Group(); scene.add(tower);
  const tGlass = kit.mat(0x86b3d4, { unique: true, roughness: 0.22, metalness: 0.25 });
  const body = kit.box(tower, [2 * HX, TOP - 2 - Y0, 2 * HZ], 0, [0, Y0, 0], { material: tGlass });
  const slabs = []; for (let y = Y0 + 4; y < TOP - 2; y += 4) slabs.push({ p: [0, y, 0], s: [2 * HX + 0.4, 0.45, 2 * HZ + 0.4] });
  const slabMesh = instBoxes(tower, kit.mat(0xeef1f3, { unique: true }), slabs, false);
  kit.box(tower, [2 * HX + 1.4, 1.2, 2 * HZ + 1.4], 0xd9dde0, [0, Y0 - 0.6, 0]);
  kit.box(tower, [2 * HX + 1.4, 2.2, 2 * HZ + 1.4], 0xd9dde0, [0, TOP - 2.2, 0]);
  kit.box(tower, [16, 3, 10], 0xb8bec4, [-6, TOP, -3]);
  for (const [x, z, w, h, d] of [[6, -8, 5, 2.2, 4], [12, -2, 3, 1.6, 3], [-14, 8, 6, 2.6, 5], [4, 6, 3, 1.4, 6], [19, 2, 2, 1.2, 2], [-2, 12, 4, 1.8, 3]]) kit.box(tower, [w, h, d], 0xa9b0b7, [x, TOP, z]);
  for (const [x, z] of [[-10, -6], [-2, -6], [8, 12]]) kit.rod(tower, [x, TOP + 3, z], [x, TOP + 11, z], 0.15, 0x777d83);
  for (let x = -18; x <= 18; x += 3) kit.box(tower, [1.8, 0.6, 1.2], 0x5f7f99, [x, TOP, -14]);
  // atrium: elevator core + mega columns under the tower
  kit.box(tower, [12, Y0, 10], 0xd8d2c6, [0, 0, 0]);
  const megaCols = [];
  for (const x of [-22, -11, 0, 11, 22]) for (const z of [-HZ, HZ]) megaCols.push(kit.box(tower, [1.6, Y0, 1.6], 0xcfd4d8, [x, 0, z]));
  for (const z of [-5.67, 5.67]) for (const x of [-HX, HX]) megaCols.push(kit.box(tower, [1.6, Y0, 1.6], 0xcfd4d8, [x, 0, z]));
  tower.visible = false;

  // conventional column forest (x-ray beat)
  const forestM = kit.mat(0xd0573f, { unique: true, emissive: 0x7a1d10, emissiveIntensity: 0.3 });
  const forest = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) forest.push(beam(kit, tower, [-19 + i * 7.6, Y0, -13 + j * 8.67], [-19 + i * 7.6, TOP - 2, -13 + j * 8.67], 0.6, forestM));
  for (let y = Y0 + 8; y < TOP - 2; y += 8) for (let j = 0; j < 4; j++) forest.push(beam(kit, tower, [-19, y, -13 + j * 8.67], [19, y, -13 + j * 8.67], 0.35, forestM));
  forest.forEach(f => (f.visible = false));
  const lblHeavy = kit.label(scene, 'HEAVY + PRICEY', [0, 118, 0], 9, { color: '#ffb0a0' }); lblHeavy.visible = false;

  // diagrid
  const dgM = kit.mat(0xe4e7ea, { unique: true, roughness: 0.5, metalness: 0.3 });
  const segs = diagridSegs({ hx: HX, hz: HZ, y0: Y0, rh: RH, rows: ROWS, nx: 4, nz: 3, out: 0.7 });
  const dg = segs.map(s => ({ ...s, m: beam(kit, tower, s.a, s.b, s.hor ? 0.45 : 0.62, dgM), lvl: s.hor ? Math.round((s.a[1] - Y0) / RH) : 0 }));
  dg.forEach(d => (d.m.visible = false));
  // highlighted triangle: row 4 on the south face, bottom nodes x = 0 and 11, top node x = 5.5
  const HRY = Y0 + 4 * RH, hiM = kit.mat(0xff6b3d, { unique: true, emissive: 0xff4a1a, emissiveIntensity: 0.6 });
  const hiZ = HZ + 1.3;
  const hiRods = [[[0, HRY, hiZ], [5.5, HRY + RH, hiZ]], [[11, HRY, hiZ], [5.5, HRY + RH, hiZ]], [[0, HRY, hiZ], [11, HRY, hiZ]]].map(([a, b]) => beam(kit, tower, a, b, 0.75, hiM));
  hiRods.forEach(r => (r.visible = false));
  const lbl4 = kit.label(scene, '4 FLOORS', [5.5, HRY + 5.5, hiZ + 1], 3.0); lbl4.visible = false;

  // skylight ring tying tower to the old walls
  const skyM = kit.mat(0xcfe8f5, { unique: true, transparent: true, opacity: 0.55, roughness: 0.1, emissive: 0x9fd0ea, emissiveIntensity: 0.25 });
  const sky = [
    kit.box(scene, [2 * WI, 0.35, WI - HZ], 0, [0, HB + 0.4, (WI + HZ) / 2], { material: skyM }),
    kit.box(scene, [2 * WI, 0.35, WI - HZ], 0, [0, HB + 0.4, -(WI + HZ) / 2], { material: skyM }),
    kit.box(scene, [WI - HX, 0.35, 2 * HZ], 0, [(WI + HX) / 2, HB + 0.4, 0], { material: skyM }),
    kit.box(scene, [WI - HX, 0.35, 2 * HZ], 0, [-(WI + HX) / 2, HB + 0.4, 0], { material: skyM }),
  ];
  const skyMull = [];
  for (let x = -WI + 4; x < WI; x += 4) for (const z of [(WI + HZ) / 2, -(WI + HZ) / 2]) skyMull.push(kit.box(scene, [0.25, 0.3, WI - HZ], 0xf0f0f0, [x, HB + 0.6, z]));
  sky.forEach(m => { m.castShadow = false; m.visible = false; });
  skyMull.forEach(m => { m.castShadow = false; m.visible = false; });
  const lblSky = kit.label(scene, 'GLASS SKYLIGHT', [0, HB + 9, -(WI + HZ) / 2], 4.2); lblSky.visible = false;

  // ---------------- atrium: Icefall + escalators + lobby people ----------------
  const IZ = 22.5, ESC_Z = 26.4;
  const iceM = kit.mat(0xd8f0fb, { unique: true, transparent: true, opacity: 0.75, roughness: 0.08, emissive: 0x8fd3f0, emissiveIntensity: 0.35 });
  const NST = 14, IX0 = -18, IX1 = 10, IY0 = 12;
  const stepX = k => IX0 + (k + 0.5) * (IX1 - IX0) / NST, stepY = k => IY0 * (1 - (k + 1) / NST);
  for (let k = 0; k < NST; k++) {
    kit.box(scene, [(IX1 - IX0) / NST + 0.2, 0.3, 4], 0, [stepX(k), stepY(k), IZ], { material: iceM });
    kit.box(scene, [0.18, IY0 / NST + 0.3, 4], 0, [stepX(k) - (IX1 - IX0) / NST / 2, stepY(k), IZ], { material: iceM });
    kit.box(scene, [(IX1 - IX0) / NST, Math.max(0.2, stepY(k)), 4.2], 0xb9c4cc, [stepX(k), 0, IZ + 0.1]).castShadow = false;
  }
  const dropsM = kit.mat(0xffffff, { emissive: 0xbfe9ff, emissiveIntensity: 0.8 });
  const drops = []; const rW = rng(14);
  for (let n = 0; n < 90; n++) drops.push({ m: kit.box(scene, [0.55, 0.12, 0.35], 0, [0, 0, 0], { material: dropsM, center: true }), ph: rW(), z: IZ - 1.7 + rW() * 3.4 });
  const stepTop = s => { const x = lerp(IX0, IX1, s), k = clamp(Math.floor(s * NST), 0, NST - 1); return [x, stepY(k) + 0.3, 0]; };
  const lblIce = kit.label(scene, 'ICEFALL', [-6, 16.5, IZ], 3.4); lblIce.visible = false;
  // escalators (up and down) beside the Icefall, against the south wall
  const escA = [12, 0.3], escB = [-16, 12.3], escLen = Math.hypot(escB[0] - escA[0], escB[1] - escA[1]), escAng = Math.atan2(escB[1] - escA[1], escA[0] - escB[0]);
  const riders = [];
  for (const [dz, dirn] of [[-0.9, 1], [0.9, -1]]) {
    const g = new THREE.Group(); g.position.set((escA[0] + escB[0]) / 2, (escA[1] + escB[1]) / 2, ESC_Z + dz); g.rotation.z = -escAng; scene.add(g);
    kit.box(g, [escLen, 0.5, 1.4], 0x9aa1a8, [0, -0.5, 0]);
    kit.box(g, [escLen, 0.9, 0.08], 0, [0, 0, 0.75], { material: iceM });
    kit.box(g, [escLen, 0.9, 0.08], 0, [0, 0, -0.75], { material: iceM });
    for (let n = 0; n < 6; n++) riders.push({ p: kit.person(scene, [0, 0, 0], 1.05), z: ESC_Z + dz, dir: dirn, ph: n / 6 });
  }
  const lobbyPeople = []; const rL = rng(21);
  for (let n = 0; n < 16; n++) lobbyPeople.push({ p: kit.person(scene, [0, 0, 0]), x0: 10 + rL() * 10, z0: 4 + rL() * 10, ph: rL() * 6, r: 2 + rL() * 2 });

  // ---------------- yard across 56th St: steel pile + furnace ----------------
  pl(scene, -30, 54, 30, 114, 0.06, 0xcdbb9a);
  for (const [s, p] of [[[60, 2, 0.2], [0, 0, 54]], [[60, 2, 0.2], [0, 0, 114]], [[0.2, 2, 60], [-30, 0, 84]], [[0.2, 2, 60], [30, 0, 84]]]) kit.box(scene, s, 0xf2b632, p);
  const steelM = kit.mat(0x7d858d, { roughness: 0.5, metalness: 0.4 });
  const pile = [];
  for (let L = 0; L < 5; L++) for (let i = 0; i < 10; i++) pile.push({ m: kit.box(scene, [0.8, 0.8, 14], 0, [7.5 + i * 1.05 + (L % 2) * 0.5, L * 0.85, 84], { material: steelM }), L, i });
  const flyK = pile.filter(b => b.L >= 3 && b.i % 1 === 0).slice(0, 10);   // 10 of 50 beams = 20 %
  const redM = kit.mat(0xe8402f, { emissive: 0xa01a10, emissiveIntensity: 0.4 });
  const lbl20 = kit.label(scene, '−20% STEEL', [12, 12, 84], 4.4); lbl20.visible = false;
  const lbl2k = kit.label(scene, '≈ 2,000 TONS SAVED', [12, 12, 84], 4.0); lbl2k.visible = false;
  const FU = [-14, 84];
  kit.box(scene, [10, 10, 10], 0x4a4f55, [FU[0], 0, FU[1]]);
  kit.box(scene, [10.6, 1.2, 10.6], 0x33373c, [FU[0], 10, FU[1]]);
  const chim = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 12, 10), kit.mat(0x5a6067)); chim.position.set(FU[0] - 2.5, 17, FU[1] - 2.5); chim.castShadow = true; scene.add(chim);
  const mouth = kit.box(scene, [0.3, 3, 4], 0xff8a2b, [FU[0] + 5.05, 1, FU[1]], { unique: true, emissive: 0xff6a00, emissiveIntensity: 1.2 });
  const smoke = []; for (let n = 0; n < 6; n++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 0), kit.mat(0xb9bcc0)); s.castShadow = false; scene.add(s); smoke.push(s); }
  const scrap = []; for (let n = 0; n < 7; n++) scrap.push(kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]));
  scrap.forEach(c => (c.visible = false));
  const hotM = kit.mat(0xff7a2a, { unique: true, emissive: 0xff4a00, emissiveIntensity: 0.9 });
  const newBeams = []; for (let n = 0; n < 5; n++) newBeams.push(kit.box(scene, [7, 0.8, 0.8], 0, [0, 0, 0], { material: hotM, center: true }));
  newBeams.forEach(b => (b.visible = false));
  const lbl85 = kit.label(scene, '85% RECYCLED', [-4, 17, 84], 4.4); lbl85.visible = false;

  // ---------------- weather: clouds + rain + downpipe ----------------
  const clouds = []; for (let n = 0; n < 8; n++) clouds.push({ g: cloud(kit, scene, n % 2 ? 0x8f969e : 0x7d848c, 1.2 + (n % 3) * 0.3), z: -30 + n * 8.5, y: 190 + (n % 3) * 5, x0: -120 + n * 22 });
  clouds.forEach(c => (c.g.visible = false));
  const NR = 320, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 3, 0.12), kit.mat(0x9cc3e6, { emissive: 0x5a8ab6, emissiveIntensity: 0.4 }), NR);
  rain.castShadow = false; rain.frustumCulled = false; scene.add(rain); rain.visible = false;
  const rR = rng(9), rainP = []; for (let n = 0; n < NR; n++) rainP.push([-46 + rR() * 92, -40 + rR() * 80, rR()]);
  const rd = new THREE.Object3D();
  const pipeM = kit.mat(0x3d8fd0, { unique: true, emissive: 0x2070c0, emissiveIntensity: 0.6 });
  const pipe = kit.rod(scene, [HX - 3, TOP - 1, TK[2]], [HX - 3, TK[1] + 10, TK[2]], 0.75, 0, { material: pipeM });
  const pipeX = kit.rod(scene, [HX - 3, TK[1] + 10, TK[2]], [TK[0], TK[1] + 10, TK[2]], 0.75, 0, { material: pipeM });
  pipe.visible = pipeX.visible = false;
  const pipeFlow = []; for (let n = 0; n < 14; n++) pipeFlow.push(kit.box(scene, [1.7, 2.4, 1.7], 0xbfe9ff, [0, 0, 0], { center: true, emissive: 0x8fd3ff, emissiveIntensity: 1 }));
  pipeFlow.forEach(b => (b.visible = false));

  // ---------------- medal + titles ----------------
  const medal = new THREE.Group(); medal.position.set(0, 206, 0); scene.add(medal);
  const goldM = kit.mat(0xf2b632, { unique: true, metalness: 0.6, roughness: 0.3, emissive: 0xb07a10, emissiveIntensity: 0.5 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(12, 12, 2, 32), goldM); disc.rotation.x = Math.PI / 2; medal.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(12, 1.2, 8, 32), kit.mat(0xffd66b, { emissive: 0xc08a20, emissiveIntensity: 0.5 })); medal.add(ring);
  const leaf = new THREE.Mesh(new THREE.ConeGeometry(4.5, 9, 6), kit.mat(0x6faa55)); leaf.position.z = 1.4; leaf.rotation.z = 0.3; leaf.scale.z = 0.3; medal.add(leaf);
  medal.visible = false;
  const lblGold = kit.label(scene, 'LEED GOLD', [0, 228, 0], 11, { color: '#ffd84a' }); lblGold.visible = false;
  const lblFirst = kit.label(scene, "NEW YORK'S FIRST", [0, 186.5, 0], 7); lblFirst.visible = false;
  const title = kit.label(scene, 'HEARST TOWER', [0, 222, 0], 24); title.visible = false;
  const sub = kit.label(scene, 'New York · 2006', [0, 190, 0], 10); sub.visible = false;

  // ---------------- traffic + pedestrians ----------------
  const cars = [], rV = rng(57);
  for (let n = 0; n < 34; n++) {
    const lane = [39, 45, 51, 57][n % 4], isCab = rV() < 0.6;
    const g = isCab ? cab(kit, scene) : kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]);
    cars.push({ g, ax: 'z', lane, v: -(9 + rV() * 6), off: rV() * 900 });
  }
  for (let n = 0; n < 16; n++) {
    const lane = n % 2 ? -39 : -45, isCab = rV() < 0.5;
    const g = isCab ? cab(kit, scene) : kit.car(scene, [0, 0, 0], P.cars[(n + 3) % P.cars.length]);
    cars.push({ g, ax: 'x', lane: n < 8 ? lane : -lane, v: (n % 2 ? 1 : -1) * (7 + rV() * 4), off: rV() * 900 });
  }
  const walkers = [], rP = rng(77);
  for (let n = 0; n < 70; n++) {
    const side = n % 4, p = kit.person(scene, [0, 0, 0]);
    walkers.push({ p, side, v: (rP() < 0.5 ? 1 : -1) * (1.1 + rP() * 0.6), off: rP() * 600, lat: rP() * 3.5, ph: rP() * 6 });
  }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.3); gus.visible = false;
  const bubBath = kit.bubble(scene, 'Birdbath!', [0, 0, 0], 0.9); bubBath.visible = false;
  const bubWhee = kit.bubble(scene, 'Wheee!', [0, 0, 0], 0.9); bubWhee.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.8); bubNext.visible = false;
  const GROOF = [16, TOP + 0.05, 12];

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showLbl = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const setT = (m, f) => { if (m.transparent !== f) { m.transparent = f; m.needsUpdate = true; } };
  const wrap = (v, a, b) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));

  const tRise = T0(7) + 0.1, tGrow0 = T0(10) + 0.15, tGrowD = D(10) * 0.8;
  const t20 = at(/^20/, T0(11), T0(11) + 2.2), t2k = at(/^2/, t20 + 0.4, T0(11) + 3.6), t85 = at(/^85/, T0(12), T0(12) + 2.2);
  const t1928 = at(/1928/, T0(3), T0(3) + 1.4), tDep = at(/depression/i, T0(3), T0(3) + 4.2), t4 = at(/^four/i, T0(10) + 1, T0(10) + 3.2);
  const t14k = at(/^14/, T0(14), T0(14) + 2.8), tFirst = at(/^first/i, T0(18), T0(18) + 1.8);

  // ---------------- timeline ----------------
  on(t => {
    const yard = (t >= T0(11) && t < T0(13));
    focusSun(yard ? 0 : 0, yard ? 84 : 0);
    const sep = t >= T0(3) && t < T0(4) ? Math.min(prog(t, T0(3), 0.6), 1 - prog(t, T1(3) - 0.5, 0.5)) * 0.55 : 0;
    setGolden(Math.max(sep, prog(t, T0(19) - 0.3, 1.6)));

    // traffic + pedestrians
    cars.forEach(c => {
      if (c.ax === 'z') { c.g.position.set(c.lane, 0, wrap(c.off + c.v * t, -500, 400)); c.g.rotation.y = Math.PI / 2; }
      else { c.g.position.set(wrap(c.off + c.v * t, -450, 450), 0, c.lane); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; }
    });
    walkers.forEach(w => {
      const s = wrap(w.off + w.v * t, -300, 300), bob = Math.abs(Math.sin(t * 7 + w.ph)) * 0.1;
      if (w.side === 0) w.p.position.set(31 + w.lat * 1.2, bob, s);
      else if (w.side === 1) w.p.position.set(61 + w.lat * 1.2, bob, s);
      else if (w.side === 2) w.p.position.set(s, bob, -34.5 + w.lat * 0.6 - (Math.abs(s) < 31 ? 0 : 0));
      else w.p.position.set(s, bob, 32 + w.lat * 0.9);
      w.p.visible = !(w.side === 0 && t >= T0(4) && t < T0(5) && Math.abs(s) < 24);
    });

    // S1 naive box drops; S2 wobble + cracks; S3 lifts away
    const drop = prog(t, T0(1) + 0.35, 0.7, ease.in), lift = prog(t, T0(3), 0.7, ease.in);
    nbox.visible = t >= T0(1) + 0.3 && t < T0(3) + 0.75;
    nbox.position.set(0, HB + 220 * (1 - drop) + 260 * lift, 0);
    nbox.rotation.z = t >= T0(2) && t < T0(3) ? Math.sin((t - T0(2)) * 18) * 0.006 : 0;
    cracks.visible = t >= T0(2) + 0.1 && t < T0(3) + 0.8;
    crackRods.forEach((r, n) => kit.growRod(r, cracks.visible ? clamp(prog(t, T0(2) + 0.1 + n * 0.04, 0.35, ease.out)) : 0));
    chunks.forEach(c => { const tt = t - (T0(2) + 0.15 + c.ph); c.m.visible = tt > 0 && t < T0(3) + 0.8 && tt < 2; if (c.m.visible) { c.m.position.set(c.x + tt * 1.5, Math.max(0.3, 23 - 9.8 * tt * tt), c.z); c.m.rotation.set(tt * 5, tt * 3, 0); } });

    // S3 ghost tower
    ghost.visible = t >= T0(3) + 0.4 && t < T0(4);
    tiers.forEach((m, n) => { m.scale.y = Math.max(0.001, prog(t, T0(3) + 0.5 + n * 0.45, 0.6, ease.out)); });
    kit.growRod(spire, prog(t, T0(3) + 2.2, 0.5));
    const crumble = prog(t, tDep - 0.1, 0.9, ease.in);
    ghostM.opacity = 0.5 * (1 - crumble); ghost.position.y = -30 * crumble;
    showLbl(lbl1928, t, t1928 - 0.15, T0(4));

    // S4 protest
    protest.forEach((q, n) => {
      q.p.visible = t >= T0(4) && t < T0(6);
      q.p.position.y = Math.abs(Math.sin(t * 6 + q.ph)) * 0.35;
      if (q.sign) q.sign.position.y = Math.max(0, Math.sin(t * 5 + q.ph)) * 0.5;
    });
    showLbl(bubHands, t, T0(4) + 0.5, T0(5)); showLbl(bubSave, t, T0(4) + 1.4, T0(5));
    showLbl(lblLandmark, t, T0(4) + 0.9, T0(5) + 0.2);

    // S6 scoop out the old floors (roof first)
    oldFloors.forEach((g, n) => {
      const k = 5 - n, ta = T0(6) + 0.3 + k * 0.32, u = prog(t, ta, 1.3, ease.in);
      g.visible = u < 0.999;
      g.position.y = (n + 1) * 4 + 160 * u; g.rotation.set(u * 0.5 * (n % 2 ? 1 : -1), u * 0.8, u * 0.3);
    });
    statues.forEach(s => (s.visible = true));

    // S7 tower rises out of the shell
    tower.visible = t >= tRise;
    tower.position.y = -(TOP + 10) * (1 - prog(t, tRise, 2.9, ease.out));
    sky.concat(skyMull).forEach((m, n) => { const k = prog(t, T0(7) + 3.0 + (n % 4) * 0.12, 0.5, ease.back); m.visible = k > 0.01; m.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k)); });
    showLbl(lblSky, t, T0(7) + 3.3, T0(8));

    // S8-S9 x-ray: column forest, then it drops away
    const xr = t >= T0(8) && t < T0(10) + 0.4 ? prog(t, T0(8), 0.5) * (1 - prog(t, T0(10), 0.4)) : 0;
    setT(tGlass, xr > 0 || (t >= T0(14) && t < T0(15)));
    const xr2 = t >= T0(14) && t < T0(15) ? prog(t, T0(14) + 0.6, 0.6) : 0;
    tGlass.opacity = 1 - 0.8 * Math.max(xr, xr2); tGlass.depthWrite = Math.max(xr, xr2) < 0.5;
    forest.forEach((f, n) => {
      const on = t >= T0(8) + 0.3 && t < T0(10);
      const g = prog(t, T0(8) + 0.3 + (n % 7) * 0.05, 0.8, ease.out) * (1 - prog(t, T0(9) + 0.1 + (n % 9) * 0.04, 0.45, ease.in));
      kit.growRod(f, on ? g : 0);
    });
    showLbl(lblHeavy, t, T0(8) + 1.0, T0(9));

    // S10 diagrid grows up the tower
    const G = t < tGrow0 ? 0 : prog(t, tGrow0, tGrowD, ease.linear) * ROWS;
    dg.forEach(d => { if (d.hor) d.m.visible = G >= Math.max(0.05, d.lvl); else kit.growRod(d.m, clamp(G - d.row)); });
    hiRods.forEach(r => (r.visible = t >= t4 - 0.1 && t < T0(11)));
    showLbl(lbl4, t, t4, T0(11));

    // S11 steel pile shrinks by 20 %
    flyK.forEach((b, n) => {
      b.m.material = t >= t20 - 0.4 && t < T0(13) ? redM : steelM;
      const u = prog(t, t20 + 0.3 + n * 0.08, 1.4, ease.in);
      b.m.visible = u < 0.999;
      b.m.position.set(7.5 + b.i * 1.05 + (b.L % 2) * 0.5 + u * 10, b.L * 0.85 + 0.4 + u * 90, 84 - u * 20);
      b.m.rotation.set(u * 2, 0, u * 1.5);
    });
    showLbl(lbl20, t, t20 - 0.1, t2k - 0.1); showLbl(lbl2k, t, t2k - 0.1, T0(12));

    // S12 scrap cars -> furnace -> new beams
    scrap.forEach((c, n) => {
      const ta = T0(12) + 0.2 + n * 0.55, u = clamp((t - ta) / 1.1);
      c.visible = t >= ta && u < 1 && t < T0(13);
      if (!c.visible) return;
      c.position.set(lerp(-62, FU[0], u), 8 + 22 * Math.sin(u * Math.PI) * 0.8 + lerp(0, 4, u), FU[1] + (n % 3 - 1) * 3 * (1 - u));
      c.rotation.set(u * 3, 0.4 * n, u * 2);
    });
    newBeams.forEach((b, n) => {
      const ta = T0(12) + 1.2 + n * 0.7, u = clamp((t - ta) / 1.3);
      b.visible = t >= ta && t < T0(13);
      if (!b.visible) return;
      b.position.set(lerp(FU[0] + 2, 4.5, ease.out(u)), 0.4 + (n % 3) * 0.85, FU[1] - 3 + (n % 3) * 3);
      hotM.emissiveIntensity = 0.9;
    });
    mouth.material.emissiveIntensity = 1 + 0.5 * Math.sin(t * 9);
    smoke.forEach((s, n) => { const u = ((t * 0.25 + n / 6) % 1); s.position.set(FU[0] - 2.5 + u * 6, 23 + u * 18, FU[1] - 2.5 + u * 2); s.scale.setScalar(0.6 + u * 2.2); });
    showLbl(lbl85, t, t85 - 0.1, T0(13));

    // S13-S14 clouds, rain, downpipe, tank
    clouds.forEach((c, n) => { c.g.visible = t >= T0(13) - 0.2 && t < T0(15); c.g.position.set(c.x0 + (t - T0(13) + 0.2) * 35, c.y, c.z); });
    rain.visible = t >= T0(13) + 0.5 && t < T0(15);
    if (rain.visible) {
      rainP.forEach(([x, z, ph], n) => {
        const inT = Math.abs(x) < HX + 1 && Math.abs(z) < HZ + 1, yMin = inT ? TOP : 0, span = 230 - yMin;
        rd.position.set(x, yMin + ((ph * span - (t * 70)) % span + span) % span, z); rd.updateMatrix(); rain.setMatrixAt(n, rd.matrix);
      });
      rain.instanceMatrix.needsUpdate = true;
    }
    const pg = prog(t, T0(14) + 0.5, D(14) * 0.6, ease.linear);
    pipe.visible = t >= T0(14) + 0.5 && t < T0(15); if (pipe.visible) kit.growRod(pipe, pg);
    pipeX.visible = pipe.visible && pg >= 1; if (pipeX.visible) kit.growRod(pipeX, prog(t, T0(14) + 0.5 + D(14) * 0.6, 0.3, ease.linear));
    pipeFlow.forEach((b, n) => {
      const u = ((t - T0(14)) * 0.55 + n / pipeFlow.length) % 1, y = lerp(TOP - 1, TK[1] + 10, u);
      b.visible = pipe.visible && u < pg; b.position.set(HX - 3, y, TK[2]);
    });
    const xb = t >= T0(14) && t < T0(15) ? prog(t, T0(14) + 1.6, 0.6) : 0;
    [stone, stoneD, winM].forEach(m => { setT(m, xb > 0); m.opacity = 1 - 0.8 * xb; m.depthWrite = xb < 0.5; });
    lobby.visible = xb < 0.5;
    const fill = prog(t, T0(14) + 0.5 + D(14) * 0.6, 1.6, ease.out);
    tankWater.scale.y = 0.3 + 9.2 * fill; tankWater.position.y = TK[1] + tankWater.scale.y / 2 + 0.05;
    showLbl(lblTank, t, Math.max(t14k, T0(14) + 1.9), T0(15));

    // S15-S17 Icefall water + escalators + lobby
    drops.forEach((d, n) => { const s = ((t * 0.22 + d.ph) % 1), p = stepTop(s); d.m.position.set(p[0], p[1] + Math.sin(t * 13 + n) * 0.05, d.z); });
    riders.forEach(r => {
      const s = ((t * 0.06 * r.dir + r.ph) % 1 + 1) % 1;
      r.p.position.set(lerp(escA[0], escB[0], s), lerp(escA[1], escB[1], s) + 0.1, r.z);
    });
    lobbyPeople.forEach(q => { const a = t * 0.35 + q.ph; q.p.position.set(q.x0 + Math.cos(a) * q.r, 0, q.z0 + Math.sin(a) * q.r * 0.6); });
    showLbl(lblIce, t, T0(15) + 1.0, T0(16));

    // S18 medal
    medal.visible = t >= T0(18) + 0.3 && t < T0(19);
    if (medal.visible) { kit.popScale(medal, prog(t, T0(18) + 0.3, 0.6, ease.back)); medal.rotation.y = (t - T0(18)) * 1.6; }
    showLbl(lblGold, t, T0(18) + 0.6, T0(19)); showLbl(lblFirst, t, tFirst - 0.1, T0(19));

    // S19-S20 titles
    showLbl(title, t, T0(19) + 0.5, T0(20)); showLbl(sub, t, T0(19) + 1.0, T0(20));

    // Gus: Icefall gag (S17) and roof (end)
    let gusOn = false;
    const g0 = [stepX(0), stepY(0) + 0.3, IZ];
    bubBath.visible = bubWhee.visible = false;
    if (t >= T0(17) && t < T0(18)) {
      gusOn = true;
      const k = prog(t, T0(17), 1.2, ease.out), tS = T0(17) + 2.1, us = prog(t, tS, T1(17) - 0.5 - tS, ease.in);
      gus.scale.setScalar(1.3);
      if (t < tS) { gus.position.set(g0[0] + lerp(-8, 0, k), g0[1] + lerp(10, 0, k), g0[2] + lerp(-6, 0, k)); gus.rotation.set(0, 0, 0); gus.userData.flap(t, k < 0.98); }
      else {
        const s = Math.min(1, us * 1.08), p = stepTop(Math.min(0.999, s));
        gus.position.set(s >= 1 ? lerp(IX1, IX1 + 4, (us * 1.08 - 1) * 12) : p[0], s >= 1 ? 0.1 : p[1] + 0.05, IZ - 0.6);
        gus.rotation.set(0, 0, -0.25 + Math.sin(t * 20) * 0.15); gus.userData.flap(t, true);
      }
      const gp = gus.position;
      bubBath.position.set(gp.x + 0.3, gp.y + 1.7, gp.z); bubWhee.position.set(gp.x + 0.3, gp.y + 1.7, gp.z);
      showLbl(bubBath, t, T0(17) + 1.2, tS); showLbl(bubWhee, t, tS + 0.3, T1(17) + 0.1);
    } else if (t >= T0(20) - 1.6) {
      gusOn = true; const k = prog(t, T0(20) - 1.6, 1.3, ease.out);
      gus.position.set(GROOF[0] + lerp(30, 0, k), GROOF[1] + lerp(26, 0, k), GROOF[2] + lerp(-20, 0, k)); gus.rotation.set(0, 0.9 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98 || Math.sin(t * 4) > 0.3); gus.position.y += k > 0.98 ? Math.abs(Math.sin(t * 8)) * 0.35 : 0;
      gus.scale.setScalar(1.6);
    }
    gus.visible = gusOn;
    bubNext.position.set(GROOF[0] + 0.6, GROOF[1] + 3.0, GROOF[2]); showLbl(bubNext, t, T0(20) + 0.7, 1e9);
  });

  // labels always draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const gusCam = t => {
    const tS = T0(17) + 2.1;
    if (t < tS) { const g = [stepX(0), stepY(0) + 0.3, IZ]; const k = prog(t, T0(17), 2.1, ease.cruise); return { pos: [g[0] + lerp(5, 3, k), g[1] + lerp(3.6, 2.2, k), 18.4], look: [g[0], g[1] + 0.8, g[2]] }; }
    const gp = gus.position; return { pos: [gp.x + 3.6, gp.y + 2.2, 18.4], look: [gp.x - 0.6, gp.y + 0.5, IZ] };
  };
  dir
    // S0 hook: fly up Eighth Avenue past cabs toward the stone base
    .add({ t0: 0, from: { pos: [49, 4.5, 230], look: [44, 5, 150] }, to: { pos: [44, 11, 62], look: [14, 14, 4] }, ease: ease.linear, push: 0, drift: 0.12 })
    // S1 the naive glass box drops on
    .add({ t0: T0(1), from: { pos: [160, 56, 200], look: [0, 78, 0] }, to: { pos: [128, 48, 160], look: [0, 84, 0] } })
    // S2 joint close-up: cracks
    .add({ t0: T0(2), from: { pos: [47, 31, 47], look: [28, 21, 28] }, to: { pos: [40, 27, 40], look: [28, 21, 28] }, push: 0 })
    // S3 1928 flashback orbit
    .add({ t0: T0(3), orbit: { center: [0, 0, 0], radius: 175, radius2: 150, height: 55, height2: 78, a0: 0.95, a1: -0.15, lookY: 86 }, push: 0 })
    // S4 street level: protesters + landmark
    .add({ t0: T0(4), from: { pos: [72, 5, 42], look: [31, 12, 4] }, to: { pos: [64, 6.5, -16], look: [31, 13, -3] }, push: 0.04 })
    // S5-S6 slide past the statues, then rise and look down as the floors get scooped out
    .follow(T0(5), (t, u) => path([
      [[44, 14, -24], [30, 15, -12]], [[42, 17, 10], [30, 16, 20]], [[70, 70, 58], [0, 12, 0]], [[52, 84, 34], [0, 6, 0]]], u))
    // S7 tower rises: from the 57th/8th corner, rising to see the skylight
    .add({ t0: T0(7), from: { pos: [54, 4, -54], look: [0, 46, 0] }, to: { pos: [66, 62, -62], look: [0, 40, 0] }, push: 0.02 })
    // S8-S9 x-ray column forest
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 120, radius2: 92, height: 90, height2: 112, a0: 2.3, a1: 1.5, lookY: 104 }, push: 0 })
    // S10 follow the diagrid up the south face
    .add({ t0: T0(10), from: { pos: [36, 32, 64], look: [2, 44, 17] }, to: { pos: [30, 128, 60], look: [4, 112, 17] }, push: 0.03, drift: 0.2 })
    // S11 steel pile in the yard
    .add({ t0: T0(11), from: { pos: [48, 22, 122], look: [10, 7, 84] }, to: { pos: [34, 13, 108], look: [10, 9, 82] }, drift: 0.3 })
    // S12 furnace
    .add({ t0: T0(12), from: { pos: [-40, 20, 126], look: [-10, 8, 84] }, to: { pos: [-4, 17, 122], look: [-6, 7, 84] }, drift: 0.2 })
    // S13-S14 clouds over the roof, then follow the rain down the pipe into the basement
    .follow(T0(13), (t, u) => path([
      [[92, 214, 96], [0, 188, 0]], [[70, 192, 64], [6, 176, 0]], [[60, 120, 50], [HX - 3, 100, TK[2]]], [[57, 56, 44], [HX - 3, 30, TK[2]]], [[54, 26, 40], [TK[0], -6, TK[2]]]], u))
    // S15-S16 inside the atrium: Icefall + escalators
    .follow(T0(15), (t, u) => path([
      [[26, 3.5, 19.2], [-2, 5, 23]], [[12, 6, 19.0], [-12, 8, 24]], [[-2, 10, 19.0], [-18, 11, 25]], [[-15, 14.5, 19.2], [6, 3, 24]]], u))
    // S17 Gus in the Icefall
    .follow(T0(17), t => gusCam(t))
    // S18 gold medal over the roof
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 140, radius2: 112, height: 182, height2: 196, a0: -0.8, a1: 0.55, lookY: 204 }, push: 0 })
    // S19-S20 golden hero shot, then in to Gus on the roof
    .add({ t0: T0(19), from: { pos: [58, 40, 262], look: [0, 118, 0] }, to: { pos: [62, 72, 200], look: [0, 122, 0] }, push: 0.05, drift: 0.55 })
    // S20 moving close orbit around Gus on the roof
    .add({ t0: T0(20), orbit: { center: GROOF, radius: 11, radius2: 6.5, height: 1.9, height2: 1.6, a0: 2.1, a1: -1.2, lookY: 1.3 }, push: 0, drift: 0 });

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), t1928, T0(5), at(/^46/, T0(8), null), T0(9), t4, t20, t2k, t85, t14k, T0(13), tFirst, T0(19) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: T0(1) + 1.05, type: 'thud' }, { t: tRise + 2.6, type: 'thud' }, { t: T0(18) + 0.3, type: 'ding' }, { t: T0(9) + 0.3, type: 'thud' });
  [t1928, T0(4) + 0.5, T0(4) + 0.9, T0(7) + 3.3, t4, t20, t2k, t85, t14k, T0(15) + 1.0, T0(17) + 1.2, T0(19) + 0.5, T0(20) + 0.7].forEach(t => sfx.push({ t, type: 'pop' }));

  // framing check: warn if a fixed shot is blocked by the city
  const occ = cityMeshes.slice(0, 2);
  dir.shots.filter(s => s.from).forEach(s => [s.from, s.to].forEach(k => { if (!kit.isClear(occ, k.pos, k.look, 2)) console.error('hearst: blocked shot at', s.t0.toFixed(1)); }));
  console.error(`hearst: ${dg.length} diagrid members, ${cityA.length + cityB.length} city blocks`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
