// Hovenring — floating cycle roundabout over a motorway junction. One block per script sentence (T0(i) = start of sentence i).
import { R_OUT, R_PATH, R_IN, R_CW, DH, MAST, NCAB, NSEG, ROAD_A, ROAD_B, cyclist, sector, ringPt, trafficLight, arrow, instBoxes, skyTex } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);

  // ---------------- ground, roads ----------------
  kit.plane(scene, [4000, 4000], P.grass, [0, -3.3, 0]);
  const Q = 620, qMat = kit.mat(0xa6d184);
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const w = Q - ROAD_B, d = Q - ROAD_A;
    kit.box(scene, [w, 3.2, d], 0, [sx * (ROAD_B + w / 2), -3, sz * (ROAD_A + d / 2)], { material: qMat });
    kit.box(scene, [w, 0.25, 1.2], 0xd9d4cb, [sx * (ROAD_B + w / 2), 0.05, sz * (ROAD_A + 0.6)]);      // pavements
    kit.box(scene, [1.2, 0.25, d], 0xd9d4cb, [sx * (ROAD_B + 0.6), 0.05, sz * (ROAD_A + d / 2)]);
  }
  const roads = new THREE.Group(); scene.add(roads);
  const asphalt = kit.mat(0x5b6168), asphaltB = kit.mat(0x646a71);
  const ra = new THREE.Mesh(new THREE.PlaneGeometry(2 * Q, 2 * ROAD_A), asphalt); ra.rotation.x = -Math.PI / 2; ra.position.y = 0.04; ra.receiveShadow = true; roads.add(ra);
  const rb = new THREE.Mesh(new THREE.PlaneGeometry(2 * ROAD_B, 2 * Q), asphaltB); rb.rotation.x = -Math.PI / 2; rb.position.y = 0.05; rb.receiveShadow = true; roads.add(rb);
  // lane markings (instanced dashes)
  const dash = [], white = kit.mat(0xf4f1ea);
  for (let x = -Q; x < Q; x += 9) if (Math.abs(x) > ROAD_B + 2) { for (const z of [-6.8, 6.8]) dash.push({ p: [x, 0.08, z], s: [4, 0.04, 0.25] }); dash.push({ p: [x, 0.08, 0], s: [9, 0.04, 0.35] }); }
  for (let z = -Q; z < Q; z += 9) if (Math.abs(z) > ROAD_A + 2) { for (const x of [-6, 6]) dash.push({ p: [x, 0.09, z], s: [0.25, 0.04, 4] }); dash.push({ p: [0, 0.09, z], s: [0.35, 0.04, 9] }); }
  for (const sx of [1, -1]) for (let k = 0; k < 9; k++) dash.push({ p: [sx * 13.2, 0.085, -ROAD_A + 1.5 + k * 2.9], s: [2.4, 0.04, 1.4] });   // zebra (bike crossing)
  for (const sz of [1, -1]) for (let k = 0; k < 7; k++) dash.push({ p: [-ROAD_B + 1.5 + k * 2.9, 0.09, sz * 16], s: [1.4, 0.04, 2.4] });
  for (const sx of [1, -1]) dash.push({ p: [sx * 16.5, 0.085, 0], s: [0.5, 0.04, 2 * ROAD_A - 1] });   // stop lines
  instBoxes(roads, white, dash, false);
  const island = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.35, 20), kit.mat(0xd9d4cb)); island.position.y = 0.2; roads.add(island);
  // retaining walls revealed when the road is lowered (dark strips along the kerbs, inside the quadrant blocks' faces)
  const wallMat = kit.mat(0xb8b2a6);
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    kit.box(scene, [Q, 1.8, 0.3], 0, [sx * (ROAD_B + Q / 2), -1.6, sz * (ROAD_A + 0.15)], { material: wallMat });
    kit.box(scene, [0.3, 1.8, Q], 0, [sx * (ROAD_B + 0.15), -1.6, sz * (ROAD_A + Q / 2)], { material: wallMat });
  }

  // context: city blocks, offices, trees, lamp posts, gantry
  const r = rng(12);
  const cityList = [], cityList2 = [], winList = [];
  for (let x = -520; x < 520; x += 34) for (let z = -520; z < 520; z += 34) {
    const cx = x + 17, cz = z + 17, rr = Math.hypot(cx, cz);
    if (rr < 150 || Math.abs(cx) < ROAD_B + 26 || Math.abs(cz) < ROAD_A + 26 || r() > 0.7) continue;
    const w = 14 + r() * 12, d = 14 + r() * 12, h = 8 + Math.pow(r(), 2) * 42;
    (r() > 0.5 ? cityList : cityList2).push({ p: [cx, h / 2, cz], s: [w, h, d] });
    for (let y = 4; y < h - 2; y += 4) winList.push({ p: [cx, y, cz], s: [w + 0.3, 1.3, d + 0.3] });
  }
  instBoxes(scene, kit.mat(P.building, { unique: true }), cityList);
  instBoxes(scene, kit.mat(P.buildingAlt, { unique: true }), cityList2);
  const winMat = kit.mat(0x7f9db8, { unique: true, roughness: 0.35, emissive: 0xffd58a, emissiveIntensity: 0 });
  instBoxes(scene, winMat, winList, false);
  // low offices near the junction
  for (const [x, z, w, d, h] of [[-75, -60, 30, 22, 14], [70, -112, 26, 20, 11], [-62, 78, 22, 30, 9], [96, -70, 34, 18, 16]]) {
    kit.box(scene, [w, h, d], 0xe3ddd2, [x, 0.2, z]);
    for (let y = 2.5; y < h - 1; y += 3) kit.box(scene, [w + 0.2, 1.2, d + 0.2], 0x7f9db8, [x, 0.2 + y, z], { roughness: 0.35 });
  }
  const offRamp = (x, z) => Math.abs(Math.abs(x) - Math.abs(z)) < 9 && Math.hypot(x, z) < 120;
  for (let n = 0; n < 220; n++) {
    const x = (r() - 0.5) * 300, z = (r() - 0.5) * 300;
    if (Math.abs(x) < ROAD_B + 4 || Math.abs(z) < ROAD_A + 4 || offRamp(x, z) || Math.hypot(x, z) < 40) continue;
    if (z > 13 && z < 34 && x > -100 && x < 30) continue;                       // keep the hook camera's lane clear
    if (z > -40 && z < -10 && x > 45 && x < 90) continue;                        // columns shot
    kit.tree(scene, [x, 0.2, z], 1.1 + r() * 0.9);
  }
  for (let x = -300; x <= 300; x += 30) if (Math.abs(x) > 100 || x < -45) for (const sz of [1, -1]) {
    kit.box(scene, [0.25, 9, 0.25], 0x8e959c, [x, 0.2, sz * (ROAD_A + 2)]);
    kit.box(scene, [2.4, 0.25, 0.4], 0x8e959c, [x, 9, sz * (ROAD_A + 1)]);
  }
  // overhead sign gantry on the motorway (blank, generic)
  for (const gx of [-110, 120]) {
    for (const sz of [1, -1]) kit.box(scene, [0.6, 8, 0.6], 0x8e959c, [gx, 0.2, sz * (ROAD_A + 1.5)]);
    kit.box(scene, [0.8, 0.8, 2 * ROAD_A + 3], 0x8e959c, [gx, 7.6, 0]);
    for (const sz of [1, -1]) { kit.box(scene, [0.3, 2.6, 7], 0x2f7d4f, [gx - 0.5, 5.2, sz * 6.5]); kit.box(scene, [0.32, 0.25, 5.5], 0xffffff, [gx - 0.55, 6.6, sz * 6.5]); kit.box(scene, [0.32, 0.25, 4], 0xffffff, [gx - 0.55, 5.9, sz * 6.5]); }
  }

  // ---------------- cars ----------------
  const headMat = kit.mat(0xfff4d6, { unique: true, emissive: 0xfff1c4, emissiveIntensity: 0 });
  const tailMat = kit.mat(0xb02a22, { unique: true, emissive: 0xff2a1a, emissiveIntensity: 0 });
  const mkCar = (n, truck = false) => {
    let g;
    if (truck) {
      g = new THREE.Group(); scene.add(g);
      kit.box(g, [8, 3.2, 2.4], [0xf4f1ea, 0xe86a5c, 0x4f8fd6][n % 3], [-1.2, 0.6, 0]);
      kit.box(g, [2.2, 2.4, 2.3], 0x3a3f47, [3.9, 0.5, 0]);
      for (const x of [-4, -1.5, 3.5]) for (const z of [1.1, -1.1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, z); g.add(w); }
      kit.box(g, [0.1, 0.35, 2.0], 0, [5.05, 0.8, 0], { material: headMat }); kit.box(g, [0.1, 0.4, 2.2], 0, [-5.25, 0.9, 0], { material: tailMat });
    } else {
      g = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]);
      kit.box(g, [0.1, 0.25, 1.4], 0, [2.12, 0.55, 0], { material: headMat }); kit.box(g, [0.1, 0.25, 1.5], 0, [-2.12, 0.6, 0], { material: tailMat });
    }
    return g;
  };
  // lanes: axis 'x' or 'z', offset, direction
  const lanes = [
    { ax: 'x', o: 4.5, dir: 1 }, { ax: 'x', o: 9.5, dir: 1 }, { ax: 'x', o: -4.5, dir: -1 }, { ax: 'x', o: -9.5, dir: -1 },
    { ax: 'z', o: -4.2, dir: 1 }, { ax: 'z', o: -7.8, dir: 1 }, { ax: 'z', o: 4.2, dir: -1 }, { ax: 'z', o: 7.8, dir: -1 },
  ];
  const LOOP = 448, VC = 14, cars = [];
  const LOOPX = 600, VX = 15, rc = rng(31);
  lanes.forEach((L, li) => {
    if (L.ax === 'x') {          // motorway: continuous flow
      for (let k = 0; k < 28; k++) cars.push({ g: mkCar(li * 7 + k * 3, L.o < -7 && k % 5 === 2), L, s: k * LOOPX / 28 + rc() * 8 + li * 7, li });
      return;
    }
    for (let k = 0; k < 9; k++) cars.push({ g: mkCar(li * 5 + k * 2), L, s: (k % 3 - 1) * 9 + Math.floor(k / 3) * 112 + (li % 2) * 3, li, k });
    return;
    for (let j = 0; j < 4; j++) {
      const n = 2 + ((li + j) % 2);
      for (let k = 0; k < n; k++) {
        const truck = L.o * L.dir > 0 && Math.abs(L.o) > 7 && k === 0 && j % 2 === 0;
        cars.push({ g: mkCar(li * 13 + j * 3 + k, truck), L, s: j * 112 + (k - (n - 1) / 2) * 9 + (li % 2) * 3, li });
      }
    }
  });
  const placeCar = (g, L, u, y) => {
    if (L.ax === 'x') { g.position.set(L.dir * u, y, L.o); g.rotation.y = L.dir > 0 ? 0 : Math.PI; }
    else { g.position.set(L.o, y, L.dir * u); g.rotation.y = L.dir > 0 ? -Math.PI / 2 : Math.PI / 2; }
  };
  // queue cars (traffic-light jam and column block): approach and stop behind a stop line
  const queues = [];
  lanes.slice(0, 4).forEach((L, li) => { for (let k = 0; k < 16; k++) queues.push({ g: mkCar(100 + li * 22 + k, k % 7 === 3 && Math.abs(L.o) > 7), L, k, li }); });

  // ---------------- cyclists on the ground (hook + traffic lights) ----------------
  const shirts = [0xff6b3d, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xe86a5c, 0x9b7fd1, 0xffffff, 0xff9fb0];
  const groundBikes = [];
  for (let n = 0; n < 14; n++) groundBikes.push({ b: cyclist(kit, scene, shirts[n % 8]), n });
  const hookBikes = [0, 1].map(n => cyclist(kit, scene, [0xff6b3d, 0x4f8fd6][n]));

  // ---------------- traffic lights ----------------
  const lights = [trafficLight(kit, scene, [-17.5, ROAD_A + 2.2], 0), trafficLight(kit, scene, [17.5, -ROAD_A - 2.2], Math.PI),
    trafficLight(kit, scene, [ROAD_B + 2.2, 17.5], -Math.PI / 2), trafficLight(kit, scene, [-ROAD_B - 2.2, -17.5], Math.PI / 2)];
  lights.forEach(l => (l.g.visible = false));

  // ---------------- tunnel cutaway block (south arm) ----------------
  const TB = new THREE.Group(); scene.add(TB); TB.visible = false;
  const TZ = 55, TH = 14;
  kit.box(TB, [64, TH - 3, 20], 0x9a7350, [0, 0, TZ + 10]);                 // deep soil
  kit.box(TB, [64, 3, 20], 0x7a5a3c, [0, TH - 3, TZ + 10]);                  // topsoil
  kit.box(TB, [20, 0.3, 20], 0x5b6168, [0, TH, TZ + 10]);                    // road slice on top
  kit.box(TB, [22, 0.3, 20], 0xa6d184, [-21 - 0, TH - 0.05, TZ + 10]); kit.box(TB, [22, 0.3, 20], 0xa6d184, [21, TH - 0.05, TZ + 10]);
  for (const x of [-4.2, 4.2]) kit.car(TB, [x, TH + 0.3, TZ + 6 + (x > 0 ? 6 : 0)], P.cars[x > 0 ? 1 : 2], x > 0 ? Math.PI / 2 : -Math.PI / 2);
  kit.tree(TB, [-24, TH + 0.1, TZ + 8], 1.6); kit.tree(TB, [25, TH + 0.1, TZ + 12], 1.4);
  for (let n = 0; n < 18; n++) kit.box(TB, [0.8 + (n % 3) * 0.4, 0.6, 0.2], 0x6f5238, [-30 + n * 3.5, 1.5 + ((n * 37) % 70) / 10, TZ - 0.12]);   // pebbles on the cut face
  for (const [y, c] of [[3.2, 0x8a6544], [7.4, 0x8f6a47], [9.6, 0x86603f]]) kit.box(TB, [64.1, 0.5, 0.2], c, [0, y, TZ - 0.05]);
  for (const [x, y, rr, c] of [[-20, 9.2, 0.9, 0x8e959c], [14, 8.6, 0.6, 0x3a7fc4], [26, 9.8, 0.5, 0xe86a5c]]) { const pm = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, 20.4, 12), kit.mat(c)); pm.rotation.x = Math.PI / 2; pm.position.set(x, y, TZ + 10); TB.add(pm); }
  for (let n = 0; n < 9; n++) kit.box(TB, [0.18, 1.2 + (n % 3) * 0.5, 0.18], 0x5b3f28, [-26 + n * 6.5, TH - 1.6 - (n % 3) * 0.4, TZ - 0.15]);
  const tunMat = kit.mat(0x2b2a2e, { unique: true });
  const tunnel = kit.box(TB, [1, 3.6, 0.3], 0, [0, 4.2, TZ - 0.2], { material: tunMat });
  const drill = new THREE.Group(); TB.add(drill);
  const drillHead = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 1.2, 10), kit.mat(0xf2b632)); drillHead.rotation.z = Math.PI / 2; drill.add(drillHead);
  kit.box(drill, [3, 2.2, 1], 0xf2b632, [-2, -1.1, 0]);
  const waterMat = kit.mat(0x3f8fd0, { unique: true, transparent: true, opacity: 0.72, roughness: 0.2, emissive: 0x1a4f80, emissiveIntensity: 0.3 });
  const water = kit.box(TB, [64.4, 1, 0.6], 0, [0, 0, TZ - 0.4], { material: waterMat });
  const tunBike = cyclist(kit, TB, 0xff6b3d);
  const lblWater = kit.label(scene, 'HIGH WATER TABLE', [0, 0, 0], 3, { color: '#bfe6ff' }); lblWater.visible = false;

  // ---------------- the ring (pivot at mast top for the wobble beat) ----------------
  const pivot = new THREE.Group(); pivot.position.set(0, 66, 0); scene.add(pivot);
  const ringG = new THREE.Group(); ringG.position.set(0, -66, 0); pivot.add(ringG);
  const deckMat = kit.mat(0xf1f0ec, { unique: true }), cwMat = kit.mat(0xc9ced3, { unique: true }), railMat = kit.mat(0xe8ecef, { unique: true, transparent: true, opacity: 0.85 });
  const ledMat = kit.mat(0xffffff, { unique: true, emissive: 0xbfe8ff, emissiveIntensity: 0 });
  const underMat = kit.mat(0xdfe6ec, { unique: true, emissive: 0xfff0d0, emissiveIntensity: 0 });
  const pathMat = kit.mat(0xd0644f, { unique: true });
  const segs = [];
  for (let i = 0; i < NSEG; i++) {
    const a0 = i / NSEG * Math.PI * 2, a1 = (i + 1) / NSEG * Math.PI * 2;
    const g = new THREE.Group(); ringG.add(g);
    g.add(sector(R_IN, R_OUT, a0, a1, DH - 0.7, DH - 0.05, deckMat));
    g.add(sector(R_IN + 0.4, R_OUT - 0.4, a0, a1, DH - 0.05, DH, pathMat));
    g.add(sector(R_CW, R_IN, a0, a1, DH - 2.4, DH + 0.35, cwMat));
    g.add(sector(R_OUT - 0.18, R_OUT, a0, a1, DH, DH + 1.15, railMat));
    g.add(sector(R_IN - 0.18, R_IN, a0, a1, DH + 0.35, DH + 1.15, railMat));
    g.add(sector(R_OUT - 0.3, R_OUT + 0.05, a0, a1, DH + 1.15, DH + 1.3, ledMat, 2));
    g.add(sector(R_CW + 0.4, R_OUT - 0.4, a0, a1, DH - 0.78, DH - 0.7, underMat, 2));
    const glowM = kit.mat(0xff8a3d, { unique: true, emissive: 0xff6a1a, emissiveIntensity: 0 });
    const glow = sector(R_CW - 0.05, R_IN + 0.05, a0, a1, DH + 0.36, DH + 0.42, glowM, 2); glow.visible = false; g.add(glow);
    segs.push({ g, a: (a0 + a1) / 2, glow, glowM });
  }
  // cables (inside the ring group so they tilt with it)
  const cabMat = kit.mat(0xf4f6f8, { unique: true, emissive: 0xffffff, emissiveIntensity: 0 });
  const cables = [], cabA = [];
  for (let k = 0; k < NCAB; k++) {
    const a = (k + 0.5) / NCAB * Math.PI * 2; cabA.push(a);
    const top = ringPt(1.0, a, 66 - (k % 2) * 1.6), bot = ringPt(R_CW + 0.6, a, DH + 0.35);
    cables.push(kit.rod(ringG, top.toArray(), bot.toArray(), 0.16, 0, { material: cabMat }));
  }
  const cabPt = (k, f) => ringPt(R_CW + 0.6, cabA[k], DH + 0.35).lerp(ringPt(1.0, cabA[k], 66 - (k % 2) * 1.6), f);
  // ring cyclists
  const ringBikes = [];
  for (let n = 0; n < 24; n++) ringBikes.push({ b: cyclist(kit, ringG, shirts[(n + 3) % 8]), a0: n / 24 * Math.PI * 2 + (n % 3) * 0.05, cw: n % 2 === 1, n });
  // inward arrows (S11) and compression label
  const arrows = [];
  for (let k = 0; k < 12; k++) { const a = cabA[k * 2], g = new THREE.Group(); ringG.add(g); const ar = arrow(kit, g, 9, 0xff4a2e, 0.7); ar.position.x = -9; g.position.copy(ringPt(R_CW + 9.5, a, DH + 1.6)); g.rotation.y = a + Math.PI; g.visible = false; arrows.push({ g, a }); }
  const lblComp = kit.label(scene, 'SQUEEZED = STABLE', [0, 0, 0], 3); lblComp.visible = false;
  const lbl72 = kit.label(scene, '72 m', [0, 0, 0], 9); lbl72.visible = false;
  const dim72 = kit.rod(scene, ringPt(R_OUT, Math.PI, DH + 9).toArray(), ringPt(R_OUT, 0, DH + 9).toArray(), 0.35, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 }); dim72.visible = false;
  // deck cutaway section (S13): shown at the cut face at angle aCut
  const CUT0 = 50, CUTN = 4, aCut = CUT0 / NSEG * Math.PI * 2;
  const secG = new THREE.Group(); scene.add(secG); secG.visible = false;
  secG.position.copy(ringPt(0, aCut, 0)); secG.rotation.y = aCut;               // local +x = radial outward, local z = tangent
  const secSteel = kit.mat(0x8e959c), secDark = kit.mat(0x30343a), secConc = kit.mat(0xb9b4aa, { unique: true });
  kit.box(secG, [R_OUT - R_IN, 0.6, 0.25], 0, [(R_IN + R_OUT) / 2, DH - 0.7, 0.13], { material: secSteel });
  kit.box(secG, [R_IN - R_CW, 2.75, 0.2], 0, [(R_CW + R_IN) / 2, DH - 2.4, 0.15], { material: secDark });
  for (const [x, y, w, h] of [[(R_CW + R_IN) / 2, DH + 0.15, R_IN - R_CW, 0.2], [(R_CW + R_IN) / 2, DH - 2.4, R_IN - R_CW, 0.2], [R_CW + 0.1, DH - 2.4, 0.2, 2.75], [R_IN - 0.1, DH - 2.4, 0.2, 2.75]]) kit.box(secG, [w, h, 0.3], 0, [x, y, 0.2], { material: secSteel });
  const conc = kit.box(secG, [R_IN - R_CW - 0.4, 1, 0.3], 0, [(R_CW + R_IN) / 2, DH - 2.2, 0.22], { material: secConc });
  const lblConc = kit.label(scene, 'CONCRETE', [0, 0, 0], 1.6); lblConc.visible = false;
  const lblDeck = kit.label(scene, 'BIKE PATH', [0, 0, 0], 1.6); lblDeck.visible = false;

  // ---------------- pylon, columns, ramps ----------------
  const pylon = new THREE.Group(); scene.add(pylon);
  const pyl = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.7, MAST, 12), kit.mat(0xf1f3f5, { unique: true, emissive: 0xcfe6ff, emissiveIntensity: 0 })); pyl.position.y = MAST / 2; pyl.castShadow = true; pylon.add(pyl);
  kit.box(pylon, [2.4, 6, 2.4], 0xdfe3e7, [0, 61.5, 0]);
  const pylonMat = pyl.material;
  const lbl70 = kit.label(scene, '70 m', [0, 0, 0], 6); lbl70.visible = false;
  const lbl24 = kit.label(scene, '0', [0, 0, 0], 6); lbl24.visible = false;
  const lbl24s = []; for (let k = 0; k <= NCAB; k++) { const l = kit.label(scene, k === NCAB ? '24 CABLES' : String(k), [0, 0, 0], 6); l.visible = false; lbl24s.push(l); }
  const columns = [];
  for (const [x, z] of [[-33.3, 4.5], [33.3, -4.5], [-31.4, -9.5], [31.4, 9.5], [4.2, 33.4], [-4.2, -33.4]]) columns.push({ m: kit.box(scene, [1.6, DH - 2.4, 1.6], 0x9aa1a8, [x, 0, z]), x, z });
  columns.forEach(c => (c.m.visible = false));
  const warn = kit.label(scene, '!', [0, 0, 0], 6, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;
  const wobWarn = kit.label(scene, '!', [0, 0, 0], 10, { color: '#ff4a2e', stroke: '#ffffff' }); wobWarn.visible = false;
  // ramps (radial, on the four diagonals), run 70 m from deck height down to the ground
  const RL = 70, RN = 14, rampA = [Math.PI / 4, 3 * Math.PI / 4, 5 * Math.PI / 4, 7 * Math.PI / 4], ramps = [];
  const rampY = rr => DH - (rr - R_OUT) / RL * (DH - 0.2);
  rampA.forEach(a => {
    const g = new THREE.Group(); g.rotation.y = a; scene.add(g);
    const parts = [];
    for (let i = 0; i < RN; i++) {
      const x0 = R_OUT - 0.5 + i * RL / RN, x1 = x0 + RL / RN + 0.3, xm = (x0 + x1) / 2, ang = Math.atan((DH - 0.2) / RL);
      const p = new THREE.Group(); p.position.set(xm, rampY(xm), 0); p.rotation.z = -ang; g.add(p);
      kit.box(p, [x1 - x0, 0.5, 4.4], 0xf1f0ec, [0, -0.5, 0]);
      kit.box(p, [x1 - x0, 0.06, 3.6], 0xd0644f, [0, 0, 0]);
      for (const z of [-2.15, 2.15]) kit.box(p, [x1 - x0, 1.1, 0.12], 0xe8ecef, [0, 0, z]);
      if (i % 2 === 1 && rampY(xm) > 1.2) kit.box(g, [0.6, rampY(xm) - 0.5, 0.6], 0xc9ced3, [xm, 0, 0]);
      parts.push(p);
    }
    ramps.push({ g, a, parts }); g.visible = false;
  });
  const rampBikes = [];
  for (let n = 0; n < 12; n++) rampBikes.push({ b: cyclist(kit, scene, shirts[(n + 5) % 8]), k: n % 4, ph: Math.floor(n / 4) / 3 });
  const lbl15 = kit.label(scene, '− 1.5 m', [0, 0, 0], 6); lbl15.visible = false;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.2); gus.visible = false;
  const gusCab = 15;                                                          // cable Gus sits on
  const gusSpot = cabPt(gusCab, 0.07), gusA = cabA[gusCab];
  const paparazzi = kit.bubble(scene, 'No photos!', [0, 0, 0], 1.6); paparazzi.visible = false;
  const lblJam = kit.label(scene, 'TRAFFIC JAM', [0, 0, 0], 2.4, { color: '#ffd84a' }); lblJam.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 0.8); nextB.visible = false;

  // ---------------- titles ----------------
  const title = kit.label(scene, 'HOVENRING', [0, 88, 0], 15); title.visible = false;
  const sub = kit.label(scene, 'Eindhoven · Netherlands', [0, 77, 0], 8); sub.visible = false;
  const lblSteel = kit.label(scene, '≈ 1,000 t OF STEEL', [0, 46, 0], 7); lblSteel.visible = false;
  const lblJamQ = kit.label(scene, 'QUEUE', [0, 0, 0], 5, { color: '#ff4a2e', stroke: '#ffffff' }); lblJamQ.visible = false;

  // overlays draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- night helper ----------------
  const nightBg = skyTex('#0b1530', '#27375e'), nightFog = new THREE.Color('#27375e');
  let dayBg = scene.background;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const tStart = (i, f) => T0(i) + D(i) * f;

  // ---------------- timeline ----------------
  on(t => {
    // --- sky: day -> night (S16-17) -> golden (S18+)
    if (!(scene.background instanceof THREE.Texture) || scene.background === nightBg) scene.background = dayBg;
    setGolden(t >= T0(18) ? prog(t, T0(18), 1.2) : 0);
    dayBg = scene.background;
    const night = inS(t, 16, 17) ? prog(t, T0(16) + 0.2, 1.4) : 0;
    if (night > 0) {
      scene.background = night > 0.5 ? nightBg : dayBg; scene.fog.color.lerp(nightFog, night);
      hemi.intensity = 1.5 - 1.15 * night; sun.intensity = 2.6 * (1 - 0.85 * night);
    } else { sun.intensity = 2.6; if (t < T0(18)) hemi.intensity = 1.5; }
    const glowK = Math.max(night, t >= T0(18) ? 0.55 : 0);
    ledMat.emissiveIntensity = 2.4 * glowK; underMat.emissiveIntensity = 1.6 * glowK; pylonMat.emissiveIntensity = 0.5 * glowK;
    cabMat.emissiveIntensity = 0.35 * glowK; headMat.emissiveIntensity = 3 * glowK; tailMat.emissiveIntensity = 3 * glowK; winMat.emissiveIntensity = 0.9 * night;
    sun.target.position.set(0, 0, 0);

    // --- road level (lowered in S14)
    const roadY = -1.5 * prog(t, T0(14) + 0.3, 1.6);
    roads.position.y = roadY;

    // --- cars (free flow), with overrides
    const queueX = inS(t, 1, 2), queueCol = inS(t, 7) || (inS(t, 8) && t < T0(8) + 0.5);
    cars.forEach(c => {
      const L = c.L;
      let u, show = true;
      if (L.ax === 'x') u = (((t * VX + c.s) % LOOPX) + LOOPX) % LOOPX - LOOPX / 2;
      else if (inS(t, 1, 2)) u = (((t * VC + 140 + c.s) % LOOP) + LOOP) % LOOP - LOOP / 2;     // cross road gets green
      else u = -(19.5 + c.k * 6.6 + (c.k > 4 ? 30 : 0));                                       // otherwise waiting at the red
      if (L.ax === 'x' && (queueX || queueCol)) show = false;
      if (L.ax === 'z' && inS(t, 3, 4) && L.dir * u > 40 && L.dir * u < 82) show = false;            // keep the tunnel block clear
      if (L.ax === 'z' && queueCol) show = false;
      c.g.visible = show; if (show) placeCar(c.g, L, u, roadY);
    });
    // queues (lights jam: stop line 16.5; columns: stop at column 36)
    queues.forEach(q => {
      const act = queueX || queueCol;
      q.g.visible = act; if (!act) return;
      const t0q = queueX ? T0(1) : T0(7), stop = queueX ? 18.5 : 38;
      const n = q.k, ta = t0q + 0.15 + n * (queueX ? 0.34 : 0.22);
      const sx = stop + 2.5 + n * 6.4;
      const back = t < ta ? (ta - t) * VC : 0;
      const u = -(sx + back);
      q.g.visible = n < (queueX ? 16 : 12) && u > -260;
      placeCar(q.g, q.L, u, roadY);
    });

    // --- ground cyclists: S0 weave across the junction; S1-S2 cross on their green
    groundBikes.forEach(gb => {
      const { b, n } = gb;
      b.visible = t < T0(3); if (!b.visible) return;
      const side = n % 2 ? 1 : -1, lane = n % 4 < 2 ? 0 : 1;
      if (n < 8) {
        // crossing the motorway along z at the bike crossings, staggered
        // crossing the cross road at its zebras (z = +-16), weaving in front of the waiting cars
        const z = side * (15.4 + lane * 1.3), per = 5.5, ph = ((t * 1.0 + n * 1.37) % per) / per;
        const x = lerp(-ROAD_B - 14, ROAD_B + 14, ph) * (n % 3 ? 1 : -1) + Math.sin(t * 2 + n) * 0.6;
        b.position.set(x, Math.abs(x) < ROAD_B ? 0.06 : 0.25, z); b.rotation.set(0, n % 3 ? 0 : Math.PI, 0);
      } else {
        // riding along the verges / crossing road B
        const z = side * (ROAD_A + 4.6 + lane * 1.4), per = 9, ph = ((t * 0.9 + n * 2.1) % per) / per;
        const x = lerp(-70, 50, ph) * (n % 3 ? 1 : -1);
        b.position.set(x, Math.abs(x) < ROAD_B ? 0.08 : 0.25, z); b.rotation.set(0, n % 3 ? 0 : Math.PI, 0);
      }
      b.userData.spin(t, 6);
    });

    hookBikes.forEach((b, n) => { b.visible = t < T0(1); b.position.set(-52 + n * 7 + t * 8, 0.3, 14.4 + n * 0.7); b.rotation.set(0, 0, 0); b.userData.spin(t, 8); });
    // --- traffic lights (S1-S2): x-road red while bikes cross
    lights.forEach((l, i) => { l.g.visible = inS(t, 1, 2); if (!l.g.visible) return; const k = prog(t, T0(1) + i * 0.12, 0.4, ease.back); l.g.scale.set(1, Math.max(0.01, k), 1); l.set(i < 2 ? (t < T0(1) + 1.2 ? 'y' : 'r') : 'g'); });
    showPop(lblJamQ, t, T0(2) + 1.0, T0(3)); lblJamQ.position.set(-75, 9 + roadY, 7);

    // --- tunnel block (S3-S4)
    const tbOn = inS(t, 3, 4);
    TB.visible = tbOn;
    TB.position.y = tbOn ? lerp(-TH - 0.5, 0, prog(t, T0(3) - 0.05, 0.9, ease.out)) : 0;
    const dig = prog(t, T0(3) + 0.6, D(3) + 0.4, ease.inOut);
    tunnel.scale.x = Math.max(0.01, 64 * dig); tunnel.position.x = -32 + 32 * dig;
    drill.position.set(-32 + 64 * dig + 1.2, 6.0, TZ - 0.6); drillHead.rotation.x = t * 12; drill.visible = dig < 0.99;
    const wl = lerp(0.8, 9.5, prog(t, T0(4) + 0.5, D(4) * 0.75, ease.inOut));
    water.scale.y = wl + Math.sin(t * 5) * 0.12; water.position.y = 0.05;
    water.visible = t >= T0(4) - 0.3;
    tunMat.color.setHex(0x2b2a2e).lerp(new THREE.Color(0x2f6fa8), prog(t, T0(4) + 1.4, 0.8));
    const bikeX = lerp(-36, -32 + 64 * dig - 5, prog(t, T0(3) + 1.0, 1.2));
    tunBike.position.set(Math.max(-31, bikeX), 2.45 + Math.max(0, Math.min(wl, 7.5) - 2.6) * 0.55 + (t > T0(4) + 1 ? Math.sin(t * 4) * 0.15 : 0), TZ - 0.9);
    tunBike.rotation.set(t > T0(4) + 1.2 ? Math.sin(t * 2.5) * 0.25 : 0, 0, 0); tunBike.userData.spin(t, t > T0(4) + 1 ? 1 : 5);
    tunBike.visible = t >= T0(3) + 1.0;
    showPop(lblWater, t, T0(4) + 0.7, T0(5)); lblWater.position.set(-14, TB.position.y + TH + 4.5, TZ - 1);

    // --- ring: segments sweep in (S6), cut away (S13)
    segs.forEach((sg, i) => {
      const ta = T0(6) + 0.1 + ((i - 18 + NSEG) % NSEG) / NSEG * 1.8;
      let v = t >= ta;
      if (inS(t, 13) && i >= CUT0 - CUTN && i < CUT0) v = false;
      sg.g.visible = v;
      if (v) { const k = prog(t, ta, 0.35, ease.back); sg.g.scale.set(1, Math.max(0.01, k), 1); }
      // S12 compression pulses running around the ring
      sg.glow.visible = inS(t, 12);
      if (sg.glow.visible) sg.glowM.emissiveIntensity = 0.3 + 2.2 * Math.pow(Math.max(0, Math.sin(sg.a * 6 - (t - T0(12)) * 7)), 3) * prog(t, T0(12) + 0.2, 0.5);
    });
    vis(dim72, t, T0(6) + 1.8, T0(7)); if (dim72.visible) kit.growRod(dim72, prog(t, T0(6) + 1.8, 0.6, ease.out));
    showPop(lbl72, t, T0(6) + 2.1, T0(7)); lbl72.position.set(0, DH + 30, 0);

    // ring wobble (S10) -> steadies (S11)
    const wob = inS(t, 10, 11) ? prog(t, T0(10) + 0.2, 1.2) * (1 - prog(t, T0(11) + 0.6, 1.6, ease.out)) : 0;
    pivot.rotation.x = Math.sin((t - T0(10)) * 3.1) * 0.075 * wob;
    pivot.rotation.z = Math.cos((t - T0(10)) * 2.3) * 0.05 * wob;
    showPop(wobWarn, t, T0(10) + 0.8, T0(11)); { const wa = lerp(0.4, 1.5, ease.cruise(clamp((t - T0(10)) / (T0(12) - T0(10))))); wobWarn.position.set(-Math.sin(wa) * R_OUT * 0.75, DH + 12, -Math.cos(wa) * R_OUT * 0.75); }
    arrows.forEach((ar, k) => { const ta = T0(11) + 0.4 + (k % 6) * 0.25; ar.g.visible = inS(t, 11) && t >= ta; if (ar.g.visible) { const s = prog(t, ta, 0.35, ease.back); ar.g.scale.setScalar(Math.max(0.01, s)); ar.g.children[0].position.x = -9 + Math.sin((t - ta) * 6) * 0.6; } });
    showPop(lblComp, t, T0(12) + 1.0, T0(13));
    { const a = 0.35 + (t - T0(12)) * 0.1; lblComp.position.copy(ringPt(R_IN, 1.4, DH + 6)); }

    // cables grow (S9)
    cables.forEach((c, k) => { const ta = T0(9) + 0.2 + k * (D(9) - 1.0) / NCAB; kit.growRod(c, t >= T0(9) ? prog(t, ta, 0.4, ease.out) : 0); });
    const nCab = t < T0(9) ? 0 : Math.min(NCAB, Math.floor((t - T0(9) - 0.2) / ((D(9) - 1.0) / NCAB)) + 1);
    lbl24s.forEach((l, k) => { l.visible = inS(t, 9) && k === nCab && t >= T0(9) + 0.3; l.position.copy(ringPt(R_OUT + 6, -0.86, DH + 5)); });
    if (nCab === NCAB && inS(t, 9)) pop(lbl24s[NCAB], t, T0(9) + 0.2 + (NCAB - 1) * (D(9) - 1.0) / NCAB + 0.4);

    // ring cyclists: hidden until S5, rise in S5, ride the ring after; bunch up in S15
    const rise = prog(t, T0(5) + 0.5, D(5) - 0.6, ease.inOut);

    ringBikes.forEach(rb => {
      const { b, n } = rb;
      b.visible = t >= T0(5);
      if (!b.visible) return;
      const w = 5.2 / R_PATH, dirS = rb.cw ? -1 : 1;
      let a = rb.a0 + dirS * w * (t - T0(5));
      let rr = R_PATH + (rb.cw ? -0.8 : 0.8), stop = false;
      if (inS(t, 15)) {
        // bunch up near Gus: everybody within ~0.9 rad ahead of the cable stops in a queue
        const k = prog(t, T0(15) + 0.8, 1.6, ease.out);
        const target = gusA - dirS * (0.06 + (n % 12) * 0.03);
        const a15 = rb.a0 + dirS * w * (T0(15) - T0(5));
        const freeA = a15 + dirS * w * (t - T0(15));
        if (n < 16) { a = lerp(freeA, target + Math.round((freeA - target) / (2 * Math.PI)) * 2 * Math.PI, k); stop = k > 0.95; rr = R_PATH + ((n % 3) - 1) * 1.0; }
        else a = freeA;
      }
      const y = DH + lerp(-DH + 0.2, 0, t < T0(6) + 0.6 ? rise : 1);
      b.position.copy(ringPt(rr, a, y)); b.rotation.set(0, a + (rb.cw ? -Math.PI / 2 : Math.PI / 2), 0);
      if (inS(t, 13)) { const ia = ((((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI)) * NSEG; if (ia > CUT0 - CUTN - 0.6 && ia < CUT0 + 0.6) b.visible = false; }
      b.userData.spin(t, stop ? 0 : 5.2);
      const ph = inS(t, 15) && n < 16 && t > T0(15) + 1.8;
      b.userData.phone.visible = ph;
      b.userData.flash.visible = ph && ((t * 7 + n * 1.7) % 3.1) < 0.35;
    });

    // pylon (S8)
    const py = prog(t, T0(8) + 0.3, 1.6, ease.out);
    pylon.visible = t >= T0(8) + 0.3; pylon.scale.y = Math.max(0.01, py);
    showPop(lbl70, t, T0(8) + 1.2, T0(9)); lbl70.position.set(0, MAST * py + 6, 0);

    // columns (S7) drop in; sink out in S8
    columns.forEach((c, i) => {
      const ta = T0(7) + 0.2 + i * 0.18, drop = prog(t, ta, 0.45, ease.in), out = prog(t, T0(8), 0.5, ease.in);
      c.m.visible = t >= ta && t < T0(8) + 0.5;
      c.m.position.y = roadY + 22 * (1 - drop) - (DH) * out + (DH - 2.4) / 2;
    });
    showPop(warn, t, T0(7) + 1.4, T0(8)); warn.position.set(40, 8, -4.5);

    // ramps unroll (S14), ramp cyclists climb after
    ramps.forEach((rp, k) => {
      rp.g.visible = t >= T0(14) + 0.2;
      rp.parts.forEach((p, i) => { const ta = T0(14) + 0.2 + k * 0.12 + i * 0.07; p.visible = t >= ta; if (p.visible) p.scale.setScalar(Math.max(0.01, prog(t, ta, 0.25, ease.back))); });
    });
    rampBikes.forEach(rb => {
      const tb = T0(14) + 1.4;
      rb.b.visible = t >= tb && !inS(t, 15); if (!rb.b.visible) return;
      const u = ((t - tb) * 0.08 + rb.ph) % 1, rr = R_OUT + RL - u * RL, a = rampA[rb.k];
      const pos = ringPt(rr, a, rampY(rr) + 0.05); pos.add(ringPt(1.0, a - Math.PI / 2, 0));
      rb.b.position.copy(pos); rb.b.rotation.set(0, a + Math.PI, Math.atan((DH - 0.2) / RL)); rb.b.userData.spin(t, 4);
    });
    showPop(lbl15, t, tStart(14, 0.45), T0(15)); lbl15.position.set(52, 4.5 + roadY, 9);

    // Gus: lands on a cable (S15); perched on the railing in the final shot (S19)
    let gOn = false;
    if (inS(t, 15)) {
      gOn = true; const k = prog(t, T0(15), 1.3, ease.out);
      const from = gusSpot.clone().add(V3(-14, 12, 10));
      gus.position.copy(from.lerp(gusSpot, k)); gus.position.y += 0.05;
      gus.rotation.set(0, -gusA + Math.PI * 0.15, 0); gus.userData.flap(t, k < 0.97);
      if (k >= 0.97) gus.rotation.y += Math.sin(t * 3) * 0.25;
    }
    if (t >= T0(19)) { gOn = true; gus.position.copy(FG.pos); gus.rotation.set(0, FG.rotY + Math.sin(t * 3.1) * 0.22, Math.sin(t * 6.2) * 0.04); gus.userData.flap(t, false); }
    gus.visible = gOn;
    showPop(paparazzi, t, T0(15) + 3.0, T0(16)); paparazzi.position.copy(gusSpot).add(V3(0.6, 2.0, 0));
    lblJam.visible = false; lblJam.position.copy(ringPt(R_PATH + 2, gusA + 0.14, DH + 7.5));

    // night facts / titles
    showPop(lblSteel, t, T0(17) + 0.3, T0(18));
    showPop(title, t, T0(18) + 0.5, T0(19));
    showPop(sub, t, T0(18) + 1.0, T0(19));
    nextB.position.copy(FG.bub); showPop(nextB, t, T0(19) + 0.5, 1e9);

    // section cutaway (S13)
    secG.visible = inS(t, 13);
    const fill = prog(t, T0(13) + 0.7, 1.6, ease.inOut);
    conc.scale.y = Math.max(0.01, 2.3 * fill);
    showPop(lblConc, t, T0(13) + 1.4, T0(14)); lblConc.position.copy(ringPt((R_CW + R_IN) / 2, aCut, DH - 4.4)).add(ringPt(1.5, aCut + Math.PI / 2, 0));
    showPop(lblDeck, t, T0(13) + 2.4, T0(14)); lblDeck.position.copy(ringPt(R_OUT + 1, aCut, DH + 3.2)).add(ringPt(1.5, aCut + Math.PI / 2, 0));
  });

  // ---------------- final shot geometry (Gus on the railing, camera dolly along the line to him) ----------------
  const aF = -2.2;                                                     // railing spot
  const FGpos = ringPt(R_OUT - 0.1, aF, DH + 1.3);
  const inward = ringPt(-1, aF, 0).normalize();
  const F = inward.clone().applyAxisAngle(V3(0, 1, 0), 0.55); F.y = -0.4; F.normalize();
  const right = new THREE.Vector3().crossVectors(F, V3(0, 1, 0)).normalize(), upc = new THREE.Vector3().crossVectors(right, F).normalize();
  const tanH = Math.tan(THREE.MathUtils.degToRad(25));
  const Dg = F.clone().addScaledVector(right, -0.12 * tanH).addScaledVector(upc, -0.52 * tanH).normalize();
  const gp0 = FGpos.clone().add(V3(0, 0.7, 0));                          // aim at Gus' body centre
  const camAt = d => gp0.clone().addScaledVector(Dg, -d);
  const facing = right.clone().multiplyScalar(0.7).addScaledVector(Dg, -0.7); facing.y = 0; facing.normalize();
  const FG = { pos: FGpos, rotY: Math.atan2(-facing.z, facing.x), bub: gp0.clone().addScaledVector(right, 1.5).addScaledVector(upc, -0.35) };

  // the last shot has no successor, so the Director spreads it over 6 s: pick the 'to' point so the camera reaches d = 6.8 at the end
  const dEnd = 16 - (16 - 6.8) * 6 / (timing.duration - T0(19));
  // ---------------- camera ----------------
  const dir = new Director(camera);
  const pc = (r0, a, y) => ringPt(r0, a, y).toArray();
  const gS = gusSpot;
  const cutF = ringPt(R_IN, aCut, DH - 1), tangent = ringPt(1, aCut - Math.PI / 2, 0);   // face normal points toward lower angles (into the gap)
  dir.add({ t0: 0, from: { pos: [-60, 3.2, 13.6], look: [-32, 0.6, 1] }, to: { pos: [-26, 3.6, 13.8], look: [-4, 0.6, -1] }, ease: ease.linear, push: 0, drift: 0.25 })
    .add({ t0: T0(1), from: { pos: [-46, 15, 44], look: [-12, 2, 4] }, to: { pos: [-30, 9, 30], look: [-10, 2.5, 2] } })
    .add({ t0: T0(2), from: { pos: [-28, 7, -24], look: [-48, 1, 5] }, to: { pos: [-118, 24, -34], look: [-82, 1, 6] }, push: 0.05 })
    .add({ t0: T0(3), from: { pos: [-46, 17, 14], look: [-16, 6, TZ] }, to: { pos: [30, 12, 24], look: [14, 5, TZ] }, push: 0.08, drift: 0.12 })
    .add({ t0: T0(5), from: { pos: [46, 3, 32], look: [20, 4, 10] }, to: { pos: [38, 6, 26], look: [12, 8, 4] }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 100, radius2: 82, height: 52, height2: 38, a0: 0.75, a1: -0.25, lookY: 2 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [74, 6, -26], look: [33, 3, -4] }, to: { pos: [56, 7, -20], look: [31, 3, 0] }, push: 0.05 })
    .add({ t0: T0(8), from: { pos: [40, 12, 52], look: [0, 6, 0] }, to: { pos: [50, 18, 62], look: [0, 44, 0] }, push: 0, drift: 0.3 })
    .add({ t0: T0(9), from: { pos: [74, 84, 86], look: [0, 38, 0] }, to: { pos: [56, 64, 66], look: [0, 26, 0] }, push: 0, drift: 0.3 })
    .add({ t0: T0(10), orbit: { center: [0, 0, 0], radius: 92, radius2: 50, height: 70, height2: 105, a0: 0.4, a1: 1.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(12), from: { pos: pc(45, 0.55, 11), look: pc(30, 1.0, DH) }, to: { pos: pc(45, 1.05, 9.5), look: pc(30, 1.5, DH) }, push: 0, drift: 0.05 })
    .add({ t0: T0(13), from: { pos: cutF.clone().addScaledVector(tangent, 18).add(ringPt(12, aCut, 4)).toArray(), look: cutF.toArray() }, to: { pos: cutF.clone().addScaledVector(tangent, 9.5).add(ringPt(5, aCut, 1.5)).toArray(), look: cutF.clone().add(ringPt(1.5, aCut, 0)).toArray() }, push: 0, drift: 0.12 })
    .add({ t0: T0(14), from: { pos: pc(R_OUT + 60, rampA[3] + 0.35, 22), look: pc(R_OUT + 10, rampA[3] + 0.1, 6) }, to: { pos: pc(R_OUT + 38, rampA[3] + 0.3, 14), look: pc(R_OUT + 2, rampA[3] - 0.05, 4) }, push: 0.05 })
    .add({ t0: T0(15), from: { pos: gS.clone().add(ringPt(18, gusA - 0.3, 3.0)).toArray(), look: gS.clone().lerp(ringPt(R_PATH, gusA - 0.05, DH + 1), 0.45).toArray() }, to: { pos: gS.clone().add(ringPt(13, gusA - 0.22, 2.0)).toArray(), look: gS.clone().lerp(ringPt(R_PATH, gusA - 0.03, DH + 1), 0.45).toArray() }, push: 0, drift: 0.1 })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 118, radius2: 80, height: 44, height2: 24, a0: 2.3, a1: 0.9, lookY: 14 }, push: 0 })
    .add({ t0: T0(18), from: { pos: [-120, 26, 110], look: [0, 40, 0] }, to: { pos: [-80, 18, 72], look: [0, 42, 0] }, push: 0, drift: 0.2 })
    .add({ t0: T0(19), from: { pos: camAt(16).toArray(), look: camAt(16).addScaledVector(F, 40).toArray() }, to: { pos: camAt(dEnd).toArray(), look: camAt(dEnd).addScaledVector(F, 40).toArray() }, ease: ease.linear, push: 0, drift: 0 });

  // punch-zooms on punchlines and numbers
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(5), at(/^72|^seventy/i, T0(6)), at(/^70|^seventy/i, T0(8)), at(/^24|^twenty/i, T0(9)), T0(10), at(/^1\.5|^one/i, T0(14)), tStart(15, 0.55), at(/^1,?000|^thousand/i, T0(17)), T0(18) + 0.5]
    .filter(x => x != null && x < T0(19)).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1), T0(2) + 1.0, T0(4) + 0.7, T0(6) + 2.1, T0(8) + 1.2, T0(13) + 1.4, tStart(14, 0.45), T0(15) + 3.0, T0(17) + 0.3, T0(18) + 0.5, T0(19) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(7) + 0.65, type: 'thud' }, { t: T0(8) + 1.9, type: 'thud' }, { t: T0(11) + 0.4, type: 'ding' }, { t: T0(9) + D(9) - 0.6, type: 'ding' });

  console.error(`hovenring: ${cars.length} cars, ${queues.length} queue cars, ${segs.length} segments`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
