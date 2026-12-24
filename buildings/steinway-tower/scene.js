// Steinway Tower (111 West 57th Street) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x = east, z = south, 1 unit = 1 m. 57th Street runs along x at z = 0. The tower lot is x in [-9, 9], z in [ZN, -14];
// Steinway Hall sits just west of it on 57th. Central Park starts two blocks north (z < -204).
import { instBoxes, dynBoxes, cab, mixer, piano, steinwayHall, tallTower } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wd = words || [];
  const at = (re, after = 0) => (Wd.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s;
  scene.fog.near = 650; scene.fog.far = 2600;            // supertall scale: keep the skyline readable

  // ---------------- streets ----------------
  const ASPH = 0x5f6368, WALK = 0xd6d2ca;
  const pl = (x0, z0, x1, z1, y, c, parent = scene) => kit.plane(parent, [x1 - x0, z1 - z0], c, [(x0 + x1) / 2, y, (z0 + z1) / 2]);
  pl(-1600, -1600, 1600, 1600, 0, WALK);
  const AVES = [[-470, -450], [-190, -170], [90, 110], [370, 390], [650, 670]];          // Broadway-ish, 7th, 6th, 5th, Madison
  const STS = [[-8, 8], [-106, -92], [-204, -186], [92, 106], [190, 204], [288, 302], [386, 400]];   // 57th, 58th, CPS(59th), 56th, 55th...
  for (const [a, b] of AVES) pl(a, -186, b, 1600, 0.04, ASPH);
  for (const [a, b] of STS) pl(-1600, a, 1600, b, 0.05, ASPH);
  const lines = [];
  for (let x = -1500; x < 1500; x += 9) if (Math.abs(x) > 6 || true) lines.push({ p: [x, 0.07, 0], s: [4, 0.02, 0.25] });
  for (let x = -1500; x < 1500; x += 9) for (const z of [-4, 4]) lines.push({ p: [x + 3, 0.07, z], s: [2.5, 0.02, 0.15] });
  instBoxes(scene, kit.mat(0xf2f0ea), lines, false);
  // crosswalks at 6th and 7th Ave on 57th
  const cw = [];
  for (const ax of [-180, 100]) for (const dx of [-14, 14]) for (let k = 0; k < 7; k++) cw.push({ p: [ax + dx, 0.08, -6.5 + k * 2.1], s: [3, 0.02, 1.1] });
  instBoxes(scene, kit.mat(0xffffff), cw, false);

  // Central Park
  pl(-1600, -1600, 1600, -204, 0.06, P.grass);
  const rT = rng(59), trunks = [], crowns = [];
  for (let n = 0; n < 900; n++) {
    const x = -1400 + rT() * 2800, z = -214 - Math.pow(rT(), 0.8) * 1100, s = 1.4 + rT() * 1.4;
    trunks.push({ p: [x, 1.2 * s, z], s: [0.5 * s, 2.4 * s, 0.5 * s] });
    crowns.push({ p: [x, 3.6 * s, z], s: [3.2 * s, 2.8 * s, 3.2 * s], r: rT() * 3 });
  }
  instBoxes(scene, kit.mat(P.trunk), trunks);
  { const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.6, 0), kit.mat(P.tree), crowns.length); const d = new THREE.Object3D();
    crowns.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
    m.castShadow = true; m.receiveShadow = true; scene.add(m); }
  const pond = kit.water(scene, [260, 120], [-150, 0.09, -520]); pond.material = pond.material;

  // ---------------- filler Midtown ----------------
  const ax = [-1500, ...AVES.flat(), 1500], sz = [-186, ...STS.slice().sort((a, b) => a[0] - b[0]).flat(), 1500].sort((a, b) => a - b);
  const cityA = [], cityB = [], cityG = [], rC = rng(5711);
  const reserved = [[-52, -92, 52, -8], [-360, -90, -300, -30], [-160, -90, -100, -30], [-540, -186, -500, -106]];
  const hit = (x0, z0, x1, z1) => reserved.some(([a, b, c, d]) => x0 < c && x1 > a && z0 < d && z1 > b);
  for (let i = 0; i < ax.length - 1; i += 2) for (let j = 0; j < sz.length - 1; j += 2) {
    const bx0 = ax[i] + 4.5, bx1 = ax[i + 1] - 4.5, bz0 = sz[j] + 4.5, bz1 = sz[j + 1] - 4.5;
    if (bx1 - bx0 < 8 || bz1 - bz0 < 8 || bz1 < -186) continue;
    for (let rr = 0; rr < 2; rr++) {
      const z0 = bz0 + (bz1 - bz0) * rr / 2, z1 = bz0 + (bz1 - bz0) * (rr + 1) / 2;
      for (let x = bx0; x < bx1 - 6;) {
        const w = Math.min(bx1 - x, 14 + rC() * 24), cx = x + w / 2, cz = (z0 + z1) / 2, d = z1 - z0 - 1;
        x += w + 1;
        if (hit(cx - w / 2, z0, cx + w / 2, z1)) continue;
        const dist = Math.hypot(cx, cz);
        const h = 16 + Math.pow(rC(), 1.7) * (dist < 300 ? 95 : 150);
        (rC() > 0.5 ? cityA : cityB).push({ p: [cx, h / 2, cz], s: [w - 1, h, d] });
        if (h > 22) for (let y = 5; y < h - 2; y += 4.2) cityG.push({ p: [cx, y, cz], s: [w - 0.6, 1.4, d + 0.4] });
      }
    }
  }
  const cityMeshes = [instBoxes(scene, kit.mat(0xcdc7bd), cityA), instBoxes(scene, kit.mat(0xb7bcc3), cityB), instBoxes(scene, kit.mat(0x7f9fba, { roughness: 0.35 }), cityG, false)];
  // Billionaires' Row neighbours (simplified massing, no labels)
  const nbrs = [
    tallTower(kit, scene, [-330, -60], [40, 50], 472, { color: 0xb9c3cc, steps: [[1, 300], [0.85, 472]] }),        // Central Park Tower
    tallTower(kit, scene, [-130, -60], [34, 44], 306, { color: 0x9fb4c8, band: 0x5c7a96, steps: [[1, 220], [0.8, 270], [0.6, 306]] }), // One57
    tallTower(kit, scene, [-520, -146], [32, 32], 290, { color: 0xe3dccd, steps: [[1, 230], [0.7, 290]] }),        // 220 CPS
    tallTower(kit, scene, [760, -30], [28, 28], 426, { color: 0xeeeeea, band: 0x4c5c6c }),                         // 432 Park
  ];
  // the block around the lot: Steinway Hall (west) and a mid-rise neighbour (east)
  const hall = steinwayHall(kit, scene, [-46, -44, -12, -12]);
  const eastN = kit.box(scene, [36, 46, 70], 0xc6c0b4, [31, 0, -47]);
  const eastBands = []; for (let y = 5; y < 44; y += 4.2) eastBands.push({ p: [31, y, -47], s: [36.4, 1.4, 70.4] });
  instBoxes(scene, kit.mat(0x7f9fba, { roughness: 0.35 }), eastBands, false);
  kit.box(scene, [34, 30, 46], 0xbdb5a7, [-29, 0, -69]);         // back of the block behind the hall
  kit.box(scene, [104, 0.3, 10], 0xc9c1b2, [0, 0, -97]);

  // the empty lot (glows in the hook)
  const lotMat = kit.mat(0xffd34a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.6 });
  const lot = kit.box(scene, [18, 0.3, 48], 0, [0, 0, -38], { material: lotMat });
  const lotPosts = []; for (const [x, z] of [[-9, -14], [9, -14], [-9, -62], [9, -62]]) lotPosts.push(kit.box(scene, [0.7, 240, 0.7], 0, [x, 0, z], { material: lotMat }));

  // ---------------- street life ----------------
  const cars = [];
  const rV = rng(7);
  for (let n = 0; n < 22; n++) {
    const lane = [-5.8, -2.2, 2.2, 5.8][n % 4], dirn = lane < 0 ? -1 : 1;
    const g = rV() < 0.6 ? cab(kit, scene) : kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]);
    cars.push({ g, lane, dirn, x0: rV() * 640, v: 9 + rV() * 6 });
  }
  for (let n = 0; n < 10; n++) {                                  // traffic on 6th and 7th Ave
    const avx = n % 2 ? 96 : -176, lane = n % 2 ? 1 : -1;
    const g = rV() < 0.6 ? cab(kit, scene) : kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]);
    cars.push({ g, ave: avx + lane * 3.5 + (n % 2 ? 4 : 0), dirn: n % 2 ? -1 : 1, x0: rV() * 640, v: 8 + rV() * 5 });
  }
  const walkers = [];
  const rW = rng(11);
  for (let n = 0; n < 90; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), z: (n % 2 ? 1 : -1) * (9.2 + rW() * 2.2), x0: rW() * 400, v: (rW() < 0.5 ? -1 : 1) * (1.1 + rW() * 0.6), ph: rW() * 6 });
  // piano movers on the north sidewalk in front of the hall
  const pno = piano(kit, scene, 1.5); const movers = [kit.person(scene), kit.person(scene)];

  // ---------------- naive fat tower ----------------
  const fatMat = kit.mat(0x8fb8d6, { unique: true, roughness: 0.3, transparent: true, opacity: 1 });
  const fat = new THREE.Group(); scene.add(fat);
  kit.box(fat, [92, 200, 80], 0, [0, 0, -51], { material: fatMat });
  const fatBandMat = kit.mat(0xf4f2ec, { unique: true, transparent: true, opacity: 1 });
  for (let y = 4; y < 200; y += 6) kit.box(fat, [92.4, 0.8, 80.4], 0, [0, y, -51], { material: fatBandMat });

  // ---------------- the tower ----------------
  const FH = 4.6, NF = 80, ROOF = NF * FH, ZN = -62, ZS0 = -14, NR = 20, RSP = (ZS0 - ZN) / NR;
  // final south edge per floor (setbacks that taper the south side like a feather)
  const SETB = [[0, -14], [18, -20], [30, -27], [45, -34], [57, -41], [67, -47], [75, -52], [NF, -55]];
  const zFinal = f => { let z = -14; for (const [ff, zz] of SETB) if (f >= ff) z = zz; return z; };
  const tw = new THREE.Group(); scene.add(tw);                    // pivot at the base (sway)
  const glassMat = kit.mat(0x9cc3de, { unique: true, roughness: 0.22, metalness: 0.25, transparent: true, opacity: 1 });
  const slabMat = kit.mat(0xf1efe9, { unique: true });
  const wallMat = kit.mat(0xffffff, { unique: true, emissive: 0x000000 });
  const ribMat = kit.mat(0xecdcbf, { unique: true, roughness: 0.6 });
  const bronzeMat = kit.mat(0x9a6a36, { unique: true, roughness: 0.35, metalness: 0.65 });
  const glassI = dynBoxes(tw, glassMat, NF), slabI = dynBoxes(tw, slabMat, NF), wallI = dynBoxes(tw, wallMat, NF * 2);
  const ribI = dynBoxes(tw, ribMat, NF * 2 * NR), brzI = dynBoxes(tw, bronzeMat, NF * 2 * (NR - 1));
  const cRed = new THREE.Color(0xe8402f), cCon = new THREE.Color(0xcfcac2);
  for (let i = 0; i < NF * 2; i++) wallI.setColorAt(i, cRed);
  const ribProt = (f, k) => 0.3 + 0.75 * (0.5 + 0.5 * Math.sin(f * 0.42 + k * 0.75));
  // crown: mechanical housing with the damper, steel cage and finial
  const crown = new THREE.Group(); tw.add(crown);
  const housingMat = kit.mat(0xd8d3ca, { unique: true, transparent: true, opacity: 1 });
  const housing = kit.box(crown, [18.4, 32, 1], 0, [0, 0, 0], { material: housingMat });
  const louvers = []; for (let y = 3; y < 30; y += 5) louvers.push(kit.box(crown, [18.6, 1.6, 1.02], 0x6b7178, [0, y, 0], { unique: true, transparent: true }));
  const damper = new THREE.Group(); crown.add(damper);
  const dBlock = kit.box(damper, [11, 6.5, 11], 0xffb43a, [0, 12, 0], { emissive: 0xff8a00, emissiveIntensity: 0.25 });
  const dCables = []; for (const [x, z] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) dCables.push(kit.rod(damper, [x, 18.5, z], [x, 31, z], 0.25, 0x333333));
  damper.visible = false;
  const steel = kit.mat(0x8e959c, { metalness: 0.6, roughness: 0.35 });
  const cage = new THREE.Group(); crown.add(cage);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kit.rod(cage, [x * 8.8, 32, z * 0.45], [x * 1.2, 56, z * 0.05], 0.45, 0, { material: steel, shadow: true });
  for (let k = 0; k < 4; k++) { const y = 36 + k * 5, s = 1 - (y - 32) / 26; kit.box(cage, [17.6 * s, 0.5, 0.9], 0, [0, y, 0], { material: steel }); }
  const finial = new THREE.Mesh(new THREE.ConeGeometry(1.1, 12, 8), steel); finial.position.y = 61; cage.add(finial);
  crown.visible = false;

  // the air rights above the hall (ghost volume)
  const ghostMat = kit.mat(0x7fd4ff, { unique: true, transparent: true, opacity: 0.35, emissive: 0x3fa9ff, emissiveIntensity: 0.6 });
  const ghost = kit.box(scene, [34, 80, 32], 0, [-29, 0, -28], { material: ghostMat }); ghost.castShadow = false;
  const ghostY0 = 66; ghost.position.y = ghostY0 + 40; ghost.visible = false;
  const ghostEdges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(34, 80, 32)), new THREE.LineBasicMaterial({ color: 0xffffff }));
  ghost.add(ghostEdges);

  // dimension line for "60 FT" across the south face, above the hall
  const dimMat = kit.mat(0xffd34a, { emissive: 0xffb000, emissiveIntensity: 0.8 });
  const dim = new THREE.Group(); tw.add(dim);
  kit.rod(dim, [-9, 80, ZS0 + 1.5], [9, 80, ZS0 + 1.5], 0.35, 0, { material: dimMat });
  for (const x of [-9, 9]) kit.rod(dim, [x, 77, ZS0 + 1.5], [x, 83, ZS0 + 1.5], 0.3, 0, { material: dimMat });
  dim.visible = false;

  // wind streaks around the top
  const windMat = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.75, emissive: 0xffffff, emissiveIntensity: 0.6 });
  const streaks = []; const rS = rng(31);
  for (let n = 0; n < 26; n++) streaks.push({ m: kit.box(scene, [10 + rS() * 14, 0.35, 0.35], 0, [0, 0, 0], { material: windMat }), y: 300 + rS() * 120, z: -70 + rS() * 70, x0: rS() * 220, v: 70 + rS() * 40 });
  streaks.forEach(s => { s.m.castShadow = false; s.m.visible = false; });

  // penthouse interior on the top floor (moves with the tower)
  const PF = NF - 1, PY = PF * FH;
  const room = new THREE.Group(); tw.add(room); room.visible = false;
  kit.box(room, [5, 0.12, 2.4], 0x6b4a32, [1, 1.0, -40]);                              // table top
  kit.box(room, [0.3, 1.0, 0.3], 0x333333, [1, 0, -40]);
  const wglass = new THREE.Group(); room.add(wglass);
  { const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.09, 0.3, 10), kit.mat(0xe9f6ff, { transparent: true, opacity: 0.8 })); bowl.position.y = 1.42; wglass.add(bowl);
    const wine = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.14, 10), kit.mat(0xb3203a)); wine.position.y = 1.36; wglass.add(wine);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 6), kit.mat(0xe9f6ff)); stem.position.y = 1.17; wglass.add(stem);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 10), kit.mat(0xe9f6ff)); foot.position.y = 1.07; wglass.add(foot); }
  wglass.position.z = -40; wglass.scale.setScalar(1.6); wglass.position.y = 1.06 - 1.06 * 1.6;
  const pp = piano(kit, room, 1.2); pp.position.set(-4.5, 0, -48); pp.rotation.y = 0.4;
  kit.box(room, [6, 0.9, 2], 0x4f6b8a, [3.5, 0, -50]); kit.box(room, [6, 1.6, 0.5], 0x4f6b8a, [3.5, 0, -51]);   // sofa
  kit.box(room, [8, 0.05, 6], 0xc9a77d, [0, 0.02, -44]);                              // rug
  const guest = kit.person(room, [3.2, 0, -39.2]); const guest2 = kit.person(room, [-1.6, 0, -40.8]);
  room.position.y = PY;
  const oops = kit.bubble(scene, 'My drink!', [0, 0, 0], 0.9); oops.visible = false;

  // mixers + pump line at the base for the pour
  const mixers = [0, 1].map(n => { const m = mixer(kit, scene); m.g.position.set(-3 + n * 13, 0, 4.2); return m; });
  mixers.forEach(m => (m.g.visible = false));
  const pump = new THREE.Group(); scene.add(pump);
  const pumpTruck = kit.box(pump, [10, 2.6, 2.6], 0xf2b632, [-16, 0, 9.6]);
  const boom = [kit.rod(pump, [-14, 2.6, 9.6], [-8, 34, -6], 0.5, P.crane, { shadow: true }), kit.rod(pump, [-8, 34, -6], [-4, 40, -18], 0.45, P.crane, { shadow: true })];
  const hose = kit.rod(pump, [-4, 40, -18], [-4, 30, -20], 0.3, 0x333333);
  pump.visible = false;
  const workers = kit.crowd(scene, 8, [-10, 8.5, 20, 11], 0, 21); workers.forEach(w => (w.visible = false));

  // Gus
  const gus = kit.pigeon(scene, 3); gus.visible = false;
  const whoa = kit.bubble(scene, 'Whoa!', [0, 0, 0], 2.4); whoa.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 3.2); next.visible = false;

  // labels
  const L = (txt, p, h, o) => { const s = kit.label(scene, txt, p, h, o); s.visible = false; return s; };
  const lbl60 = L('60 FT', [0, 0, 0], 8); tw.add(lbl60); lbl60.position.set(0, 89, ZS0 + 1.5);
  const lblH = L('1,428 FT', [0, 0, 0], 16); tw.add(lblH); lblH.position.set(0, 455, -38);
  const lbl24 = L('1 : 24', [85, 260, -20], 70);
  const lblLand = L('LANDMARK · 1925', [-29, 21.5, -10], 3.2);
  const lblAir = L('AIR RIGHTS', [-29, 158, -28], 12);
  const lblPsi = L('14,000 PSI', [4, 12, 4], 3.4);
  const lbl800 = L('800 T', [0, 0, 0], 5.5); crown.add(lbl800); lbl800.position.set(0, 25, 0);
  const title = L('STEINWAY TOWER', [-120, 330, -14], 34);
  const sub = L('New York', [-120, 280, -14], 22);

  // ---------------- tower layout per frame ----------------
  const B5 = () => T0(5) + 0.25, B5d = () => D(5) - 0.7;                    // floors fly in during S5
  const buildK = f => (B5() + (f / NF) * B5d());
  let swayNow = 0;
  function layoutTower(t) {
    const setK = prog(t, T0(17) + 0.3, D(17) - 0.6, ease.inOut);
    const wallGrow = t < T0(9) ? 0 : prog(t, T0(9) + 0.3, D(9) - 0.6, ease.inOut) * (NF + 1);
    const pour = t < T0(10) ? 0 : prog(t, T0(10) + 0.4, D(10) - 0.6, ease.inOut) * (NF + 1);
    const tc = t < T0(14) ? 0 : 10 + prog(t, T0(14) + 0.2, D(14) + D(15) * 0.8, ease.linear) * (NF - 9);
    let topZ = ZS0;
    for (let f = 0; f < NF; f++) {
      const zs = lerp(ZS0, zFinal(f), clamp(setK * 1.6 - (f / NF) * 0.6));
      const depth = zs - ZN, mid = (ZN + zs) / 2;
      if (f === NF - 1) topZ = zs;
      const tb = buildK(f), k = t < tb ? -1 : prog(t, tb, 0.8, ease.inOut);
      if (k < 0) { glassI.userData.hide(f); slabI.userData.hide(f); wallI.userData.hide(2 * f); wallI.userData.hide(2 * f + 1); }
      else {
        // fly from the ghost volume above the hall to the final floor
        const sy = 70 + (f % 16) * 5, x = lerp(-29, 0, k), y = lerp(sy, f * FH, k) + Math.sin(k * Math.PI) * 18, z = lerp(-28, mid, k);
        const w = lerp(34, 17.2, k), dd = lerp(32, depth - 0.4, k);
        glassI.userData.set(f, x, y + (FH - 0.45) / 2, z, w, FH - 0.45, dd);
        slabI.userData.set(f, x, y + FH - 0.225, z, w + 1, 0.45, lerp(32, depth, k));
        const wk = clamp(wallGrow - f);
        for (const s of [0, 1]) {
          if (wk <= 0) wallI.userData.hide(2 * f + s);
          else wallI.userData.set(2 * f + s, (s ? 1 : -1) * 8.85, f * FH + FH * wk / 2, mid, 0.9, FH * wk, depth);
          wallI.setColorAt(2 * f + s, f < pour ? cCon : cRed);
        }
      }
      // terracotta ribs + bronze lace on the east/west walls
      const on = k >= 1 && f < tc;
      const pop = on ? clamp((tc - f) * 1.5) : 0;
      for (const s of [0, 1]) for (let r = 0; r < NR; r++) {
        const i = (f * 2 + s) * NR + r, z = ZN + (r + 0.5) * RSP;
        if (!on || z > zs - 0.4) { ribI.userData.hide(i); continue; }
        const pr = ribProt(f, r) * pop;
        ribI.userData.set(i, (s ? 1 : -1) * (9.3 + pr / 2), f * FH + FH / 2, z, pr, FH * 0.99, 0.75);
      }
      for (const s of [0, 1]) for (let r = 0; r < NR - 1; r++) {
        const i = (f * 2 + s) * (NR - 1) + r, z = ZN + (r + 1) * RSP;
        if (!on || z > zs - 0.6) { brzI.userData.hide(i); continue; }
        const y = f * FH + FH * (0.5 + 0.42 * Math.sin(r * 0.8 + f * 0.25));
        brzI.userData.set(i, (s ? 1 : -1) * (9.45 + 0.2 * pop), y, z, 0.25 * pop, 0.32, RSP + 0.2);
      }
    }
    [glassI, slabI, wallI, ribI, brzI].forEach(m => m.userData.done());
    // crown follows the top floor
    crown.visible = t >= buildK(NF - 1) + 0.6;
    const cd = topZ - ZN;
    crown.position.set(0, ROOF, (ZN + topZ) / 2);
    housing.scale.z = cd; louvers.forEach(l => (l.scale.z = cd));
    if (crown.visible) kit.popScale(cage, prog(t, buildK(NF - 1) + 0.6, 0.5, ease.back));
    return topZ;
  }

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const tmpV = new THREE.Vector3();

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(18) - 0.3, 1.6));

    // traffic + pedestrians
    for (const c of cars) {
      const u = ((c.x0 + c.v * t) % 640 + 640) % 640 - 320;
      if (c.ave !== undefined) { const v = ((c.x0 + c.v * t) % 480 + 480) % 480; c.g.position.set(c.ave, 0, c.dirn > 0 ? v - 180 : 300 - v); c.g.rotation.y = c.dirn > 0 ? -Math.PI / 2 : Math.PI / 2; }
      else { c.g.position.set(c.dirn * u, 0, c.lane); c.g.rotation.y = c.dirn > 0 ? 0 : Math.PI; }
      if (c.ave === undefined && t >= T0(10) - 0.05 && t < T0(11) && c.lane > 0 && Math.abs(c.g.position.x - 3) < 24) c.g.position.y = -50;   // clear the lane for the mixers
      else c.g.position.y = 0;
    }
    walkers.forEach(w => { const x = ((w.x0 + w.v * t) % 400 + 400) % 400 - 200; w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.ph)) * 0.1, w.z); w.p.rotation.y = w.v > 0 ? 0 : Math.PI; });

    // S0 lot glow
    const lotOn = t < T0(5) + 0.5;
    lot.visible = lotOn; lotPosts.forEach(p => (p.visible = t < T0(1) + 0.5 || (t >= T0(4) && lotOn)));
    lotMat.emissiveIntensity = 0.5 + 0.5 * Math.sin(t * 6);

    // S1-S3 fat tower rises, then turns red and sinks
    const fatOn = t >= T0(1) && t < T0(4);
    fat.visible = fatOn;
    const rise = prog(t, T0(1) + 0.1, 1.8, ease.out), sink = prog(t, T0(2) + 0.3, D(2) + 0.8, ease.in);
    fat.scale.y = Math.max(0.001, rise * (1 - sink));
    const red = prog(t, T0(2), 0.3);
    fat.visible = fatOn && t < T0(3) + 0.6;
    fatMat.color.setHex(0x8fb8d6).lerp(new THREE.Color(0xe8402f), red); fatMat.opacity = 1 - 0.45 * red; fatMat.depthWrite = red < 0.5;
    fatBandMat.opacity = 1 - 0.45 * red;
    // piano movers wheel a piano out of the hall during S3
    const pk = prog(t, T0(2) - 0.2, D(2) + D(3), ease.linear);
    pno.visible = t >= T0(2) - 0.3 && t < T0(5);
    pno.position.set(lerp(-52, -16, pk), 0, -9.5); pno.rotation.y = Math.PI; pno.userData.lid.rotation.x = -0.6 - 0.15 * Math.sin(t * 3);
    movers.forEach((m, n) => { m.visible = pno.visible; m.position.set(pno.position.x + (n ? 3.2 : -3.4), Math.abs(Math.sin(t * 9 + n)) * 0.12, -9.5 + (n ? 0.8 : -0.6)); });
    showPop(lblLand, t, T0(3) + 0.4, T0(4));

    // S4-S5 air rights ghost volume
    const leave = clamp((t - B5()) / B5d());
    ghost.visible = t >= T0(4) + 0.1 && leave < 0.98;
    if (ghost.visible) { const g = prog(t, T0(4) + 0.1, 0.6, ease.back) * (1 - leave); ghost.scale.set(1, Math.max(0.01, g), 1); ghost.position.y = ghostY0 + 40 * Math.max(0.01, g); ghostMat.opacity = 0.25 + 0.15 * Math.sin(t * 7); }
    showPop(lblAir, t, T0(4) + 0.3, B5() + 0.8);

    // tower
    const topZ = layoutTower(t);
    // sway: S8 big, then fades once the damper comes in
    let sway = 0;
    if (t >= T0(8)) {
      const amp = 0.016 * prog(t, T0(8), 0.8) * (1 - 0.6 * prog(t, T0(9), 0.6)) * (1 - 0.9 * prog(t, T0(13) + 1.2, 2.5));
      sway = t < T0(14) ? amp * Math.sin((t - T0(8)) * 3.1) : 0;
      if (t >= T0(11) && t < T0(12)) sway = 0.003 * Math.sin((t - T0(11)) * 3.1);   // gentle (it's a penthouse, not a storm)
    }
    swayNow = sway; tw.rotation.z = sway;
    glassMat.opacity = t >= T0(9) && t < T0(10) ? 0.55 : 1; glassMat.depthWrite = glassMat.opacity > 0.9;
    wallMat.emissive.setHex(t >= T0(9) && t < T0(10) ? 0x551008 : 0x000000);
    streaks.forEach(s => { s.m.visible = (t >= T0(8) && t < T0(9)) || (t >= T0(12) && t < T0(14)); if (s.m.visible) s.m.position.set(-110 + ((s.x0 + s.v * t) % 220), s.y, s.z); });
    dim.visible = t >= T0(6) && t < T0(7); if (dim.visible) dim.scale.x = Math.max(0.01, prog(t, T0(6) + 0.2, 0.5, ease.out));
    showPop(lbl60, t, T0(6) + 0.3, T0(7));
    showPop(lblH, t, T0(6) + 1.6, T0(7));
    showPop(lbl24, t, T0(7) + 0.4, T0(8));

    // S10 pour: mixers + pump
    const pourOn = t >= T0(10) && t < T0(11);
    mixers.forEach((m, n) => { m.g.visible = pourOn; m.drum.rotation.x = t * (3 + n); });
    pump.visible = pourOn; workers.forEach((w, n) => { w.visible = pourOn; w.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.1; });
    showPop(lblPsi, t, T0(10) + 0.6, T0(11));

    // S11 penthouse: the glass slides as the tower sways
    room.visible = t >= T0(11) - 0.05 && t < T0(12);
    wglass.position.x = 1 + Math.sin((t - T0(11)) * 3.1 - 0.6) * 1.7;
    tmpV.set(-1.6, PY + 2.4, -40.8); tw.localToWorld(tmpV); oops.position.copy(tmpV);
    showPop(oops, t, T0(11) + 1.6, T0(12));

    // S12-S13 damper (x-ray crown)
    const xr = t >= T0(12) && t < T0(14) ? prog(t, T0(12), 0.4) : 0;
    housingMat.opacity = 1 - 0.78 * xr; housingMat.depthWrite = xr < 0.5; louvers.forEach(l => { l.material.opacity = 1 - 0.85 * xr; l.material.depthWrite = xr < 0.5; });
    damper.visible = xr > 0.05;
    damper.position.set(clamp(swayNow * 420 + (t < T0(14) ? 2.4 * Math.sin((t - T0(12)) * 2.6) : 0), -3.6, 3.6), 0, 0);
    showPop(lbl800, t, at(/800/, T0(13)) ?? T0(13) + 1.0, T1(13) - 0.9);

    // S16 Gus slides down the bronze lace
    let gusOn = false;
    const GZ = -40, GY = 31 * FH;
    if (t >= T0(16) && t < T0(17)) {
      gusOn = true;
      const land = prog(t, T0(16), 1.0, ease.out), slide = prog(t, T0(16) + 1.6, D(16) - 1.8, ease.in);
      gus.position.set(lerp(40, 11.4, land), GY + lerp(20, 0, land) - slide * 3 * FH, lerp(-10, GZ, land));
      gus.rotation.set(0, Math.PI / 2 + 0.3, slide > 0 && slide < 1 ? 0.25 * Math.sin(t * 20) : 0);
      gus.userData.flap(t, land < 0.98 || (slide > 0 && slide < 1));
      whoa.position.set(gus.position.x + 1, gus.position.y + 4.6, gus.position.z + 1.5);
    }
    showPop(whoa, t, T0(16) + 1.7, T0(17));
    // S19 Gus on the crown
    if (t >= T0(19) - 0.2) {
      gusOn = true; const k = prog(t, T0(19) - 0.2, 1.4, ease.out);
      const cz = (ZN + topZ) / 2;
      gus.position.set(lerp(40, 4.5, k), ROOF + 32 + lerp(25, 0, k), cz + lerp(30, 2.5, k)); gus.rotation.set(0, 0.6 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0);
      gus.userData.flap(t, k < 0.98);
      next.position.set(gus.position.x + 1.2, gus.position.y + 4.8, gus.position.z + 1);
    }
    gus.visible = gusOn;
    showPop(next, t, T0(19) + 1.2, 1e9);

    // S18 titles
    showPop(title, t, T0(18) + 0.6, T0(19));
    showPop(sub, t, T0(18) + 1.1, T0(19));
  });

  // ---------------- camera ----------------
  // final world state for the isClear checks
  const occluders = [];
  [...cityMeshes, hall.g, eastN, ...nbrs].forEach(o => o.traverse(x => x.isMesh && occluders.push(x)));
  const pick = (cands, look) => cands.find(c => kit.isClear(occluders, c, look, 2)) || cands[cands.length - 1];
  const heroA = pick([[170, 140, 430], [150, 170, 430], [120, 200, 440]], [0, 200, -38]);
  const heroB = pick([[70, 190, 330], [60, 220, 330], [40, 250, 340]], [0, 230, -38]);

  const dir = new Director(camera);
  const cz = -38;
  dir.add({ t0: 0, from: { pos: [-130, 2.4, 7.4], look: [-90, 3, 0] }, to: { pos: [-10, 4, 7.6], look: [0, 40, -38] }, ease: ease.linear, push: 0, drift: 0.12 })
    .add({ t0: T0(1), from: { pos: [70, 115, 150], look: [0, 70, -50] }, to: { pos: [140, 210, 215], look: [0, 125, -50] }, drift: 0.3 })
    .add({ t0: T0(2), from: { pos: [-70, 4, 11], look: [-36, 12, -12] }, to: { pos: [-18, 3.2, 11], look: [-30, 16, -12] }, push: 0.04, drift: 0.08 })
    .add({ t0: T0(4), from: { pos: [-95, 95, 70], look: [-25, 95, -30] }, to: { pos: [85, 250, 150], look: [0, 230, -38] }, drift: 0.25 })
    .add({ t0: T0(6), from: { pos: [22, 30, 9], look: [0, 90, -38] }, to: { pos: [34, 400, 9], look: [0, 445, -38] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .add({ t0: T0(7), orbit: { center: [0, 0, cz], radius: 380, radius2: 560, height: 110, height2: 240, a0: 0.55, a1: 0.15, lookY: 220 }, push: 0 })
    .add({ t0: T0(8), from: { pos: [85, 395, 55], look: [0, 375, cz] }, to: { pos: [48, 410, 28], look: [0, 395, cz] }, drift: 0.25 })
    .add({ t0: T0(9), from: { pos: [40, 26, 9], look: [0, 80, cz] }, to: { pos: [60, 320, 9], look: [0, 330, cz] }, ease: ease.inOut, push: 0, drift: 0.25 })
    .add({ t0: T0(10), from: { pos: [42, 4.5, 10.5], look: [4, 6, -4] }, to: { pos: [26, 6, 10.5], look: [0, 55, -30] }, ease: ease.inOut, push: 0, drift: 0.12 })
    .add({ t0: T0(11), from: { pos: [3.8, PY + 2.0, -30.5], look: [0.5, PY + 1.3, -42] }, to: { pos: [1.6, PY + 1.6, -35.5], look: [0.8, PY + 1.3, -41] }, push: 0, drift: 0.3 })
    .add({ t0: T0(12), from: { pos: [40, ROOF + 52, 6], look: [0, ROOF + 15, cz] }, to: { pos: [19, ROOF + 37, -21], look: [0, ROOF + 15, cz] }, ease: ease.linear, drift: 0.8 })
    .add({ t0: T0(14), from: { pos: [30, 50, -16], look: [9, 54, -40] }, to: { pos: [40, 300, -8], look: [9, 315, -40] }, ease: ease.inOut, push: 0, drift: 0.12 })
    .add({ t0: T0(16), from: { pos: [31, 31 * FH - 1, -21], look: [10, 31 * FH - 6, -40] }, to: { pos: [27, 31 * FH - 6, -25], look: [10, 31 * FH - 8.5, -40] }, push: 0, drift: 0.15 })
    .add({ t0: T0(17), orbit: { center: [0, 0, cz], radius: 330, radius2: 260, height: 200, height2: 300, a0: 1.95, a1: 1.3, lookY: 260 }, push: 0 })
    .add({ t0: T0(18), from: { pos: heroA, look: [0, 200, cz] }, to: { pos: heroB, look: [0, 225, cz] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .add({ t0: T0(19), orbit: { center: [4.5, ROOF + 32, -56], radius: 22, radius2: 14, height: 15, height2: 10, a0: 0.2, a1: 2.4, lookY: 1.5 }, push: 0 });
  const pn = [T0(2), T0(4), T0(8), T0(12), T0(14), at(/^60/), at(/428/), at(/^24/), at(/^14/), at(/^800/), T0(18) + 0.6].filter(x => x != null);
  dir.punch(pn.map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 0.4, T0(4) + 0.3, T0(6) + 0.3, T0(6) + 1.6, T0(7) + 0.4, T0(10) + 0.6, T0(11) + 1.6, T0(16) + 1.7, T0(18) + 0.6, T0(19) + 1.2].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.6, type: 'thud' }, { t: T0(5) + D(5) - 0.3, type: 'ding' }, { t: T0(13) + 1.5, type: 'ding' }, { t: T1(17) - 0.4, type: 'ding' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
