// Glaumbaer, North Iceland: a passage farmhouse of thirteen turf houses on light timber frames. One block per sentence (T0(i) = start of sentence i).
import { withFollow, screenPlace, toScreen, inst, instBoxes, folk, turfWallTexture, grassTexture, sodTexture, plankTexture, rockTexture, boxUV, sheep, horse } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const W = words || [];
  const wt = (re, i, fb = 0.5) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + Math.min(fb, D(i) - 0.3); };
  const dm = new THREE.Object3D();
  const TAU = Math.PI * 2;
  scene.fog.near = 260; scene.fog.far = 1400;

  // ---------------- materials ----------------
  const meadowTex = grassTexture(4, [96, 124, 62], 1800); meadowTex.repeat.set(700, 700);
  const roofTex = grassTexture(7, [88, 132, 56], 1600); roofTex.repeat.set(2, 2);
  const roofMat = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 1 });
  const turfTex = turfWallTexture(3); const turfMat = new THREE.MeshStandardMaterial({ map: turfTex, roughness: 1 });
  const plankMat = new THREE.MeshStandardMaterial({ map: plankTexture(13), roughness: 0.9 });
  const sodMat = new THREE.MeshStandardMaterial({ map: sodTexture(9), roughness: 1 });
  const rockMat = new THREE.MeshStandardMaterial({ map: rockTexture(17), roughness: 1 });
  const woodMat = kit.mat(0x7a5a3a), timberMat = kit.mat(0x9a7448), driftMat = kit.mat(0xb8b0a2);
  const darkMat = kit.mat(0x221a14), whiteMat = kit.mat(0xf2efe6), soilMat = kit.mat(0x4a3622);

  // ---------------- ground, tussocks, mountains, road ----------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ map: meadowTex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const HOOK = { x: 34, z0: 132, z1: 100 };
  { const r = rng(5), N = 2600, tg = new THREE.SphereGeometry(1, 7, 5, 0, TAU, 0, Math.PI / 2);
    const tus = inst(scene, tg, new THREE.MeshStandardMaterial({ map: grassTexture(11, [104, 120, 60], 900), roughness: 1 }), N);
    const col = new THREE.Color(); let n = 0;
    for (let k = 0; k < N * 3 && n < N; k++) {
      let x, z;
      if (k % 3 === 0) { x = HOOK.x + (r() - 0.5) * 16; z = HOOK.z1 - 8 + r() * (HOOK.z0 - HOOK.z1 + 16); }
      else { x = (r() - 0.5) * 260; z = (r() - 0.5) * 260; }
      if (x > -30 && x < 30 && z > -40 && z < 30) continue;            // farm + yard
      if (Math.abs(x - HOOK.x) < 0.9 && z > HOOK.z1 - 4 && z < HOOK.z0 + 4) continue;   // camera lane
      if (z > 64 && z < 76) continue;                                  // road
      dm.position.set(x, -0.05, z); dm.rotation.set(0, r() * 3, 0); const s = 0.25 + r() * 0.45; dm.scale.set(s * (1 + r() * 0.6), s * (0.7 + r() * 0.7), s); dm.updateMatrix();
      tus.setMatrixAt(n, dm.matrix); tus.setColorAt(n, col.setHSL(0.2 + r() * 0.08, 0.35 + r() * 0.2, 0.3 + r() * 0.18)); n++; }
    tus.count = n; tus.instanceMatrix.needsUpdate = true; tus.instanceColor.needsUpdate = true; }
  { const r = rng(8), N = 500, rocks = inst(scene, new THREE.DodecahedronGeometry(0.5, 0), rockMat, N);
    for (let i = 0; i < N; i++) { let x, z; do { x = i % 2 ? HOOK.x + (r() - 0.5) * 18 : (r() - 0.5) * 240; z = i % 2 ? HOOK.z1 - 6 + r() * 60 : (r() - 0.5) * 240; } while ((x > -30 && x < 30 && z > -40 && z < 30) || (Math.abs(x - HOOK.x) < 1.2 && z > HOOK.z1 - 4) || (z > 64 && z < 76));
      dm.position.set(x, 0.05, z); dm.rotation.set(r() * 3, r() * 3, 0); const s = 0.3 + r() * 0.9; dm.scale.set(s, s * 0.6, s); dm.updateMatrix(); rocks.setMatrixAt(i, dm.matrix); }
    rocks.instanceMatrix.needsUpdate = true; }
  // snow patches on the far meadow
  { const r = rng(19), N = 80, sp = inst(scene, new THREE.CircleGeometry(1, 10), kit.mat(0xf4f6f8), N, false);
    for (let i = 0; i < N; i++) { const a = r() * TAU, rr = 90 + r() * 180; dm.position.set(Math.sin(a) * rr, 0.04, Math.cos(a) * rr); dm.rotation.set(-Math.PI / 2, 0, r() * 3); dm.scale.set(2 + r() * 6, 1 + r() * 3, 1); dm.updateMatrix(); sp.setMatrixAt(i, dm.matrix); }
    sp.instanceMatrix.needsUpdate = true; }
  // mountains ring the valley, snow caps
  { const r = rng(31), N = 60, mg = new THREE.ConeGeometry(1, 1, 7, 3); mg.translate(0, 0.5, 0);
    { const P = mg.attributes.position, rr = rng(2); for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y > 0.02 && y < 0.98) { P.setX(i, P.getX(i) * (0.85 + rr() * 0.35)); P.setZ(i, P.getZ(i) * (0.85 + rr() * 0.35)); } } mg.computeVertexNormals(); }
    const mts = inst(scene, mg, new THREE.MeshStandardMaterial({ color: 0x6f7468, roughness: 1, flatShading: true }), N, false);
    const caps = inst(scene, mg, new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.9, flatShading: true }), N, false);
    for (let i = 0; i < N; i++) { const a = i / N * TAU + r() * 0.08; if (Math.abs(((a - 0.0) + TAU) % TAU - 0) < 0.0) continue; const rr = 520 + r() * 380; const s = 120 + r() * 160, h = 140 + r() * 220;
      dm.position.set(Math.sin(a) * rr, -2, Math.cos(a) * rr); dm.rotation.set(0, r() * 3, 0); dm.scale.set(s * (1.2 + r()), h, s); dm.updateMatrix(); mts.setMatrixAt(i, dm.matrix);
      dm.position.y = -2 + h * 0.62; dm.scale.set(s * (1.2 + r() * 0) * 0.4, h * 0.38, s * 0.4); dm.updateMatrix(); caps.setMatrixAt(i, dm.matrix); }
    mts.instanceMatrix.needsUpdate = caps.instanceMatrix.needsUpdate = true; }
  const road = new THREE.Mesh(new THREE.PlaneGeometry(900, 6), kit.mat(0x7a766e)); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.05, 70); scene.add(road);
  const cars = []; for (let k = 0; k < 5; k++) cars.push(kit.car(scene, [0, 0, 0], style.PALETTE.cars[k % 7], 0));
  // yard: trodden earth in front of the gables, low turf yard wall where Gus ends
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(46, 22), kit.mat(0x7f7a52)); yard.rotation.x = -Math.PI / 2; yard.position.set(-3, 0.03, 9); yard.receiveShadow = true; scene.add(yard);
  const yardWall = new THREE.Mesh(boxUV(16, 1.0, 1.1, 2), turfMat); yardWall.position.set(-13, 0.5, 15); yardWall.castShadow = yardWall.receiveShadow = true; scene.add(yardWall);
  { const top = new THREE.Mesh(boxUV(16.2, 0.12, 1.2, 2), roofMat); top.position.set(-13, 1.06, 15); scene.add(top); }

  // ---------------- house builder ----------------
  // local: front gable at z=0, house runs to z=-d, ridge along z. Returns group + parts.
  const WALLH = 2.3, TH = 1.2;
  const triGeo = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: false }); };
  const allHouseMeshes = [];
  function makeHouse({ w = 6, d = 9, ridge = 4.6, wooden = true, walls = true, roof = true }) {
    const g = new THREE.Group();
    const P = { g, w, d, ridge, roofs: [], walls: [], front: null };
    if (walls) for (const s of [-1, 1]) { const m = new THREE.Mesh(boxUV(TH, WALLH, d, 2), turfMat); m.position.set(s * (w / 2 - TH / 2), WALLH / 2, -d / 2); m.castShadow = m.receiveShadow = true; g.add(m); P.walls.push(m); allHouseMeshes.push(m); }
    if (walls) { const m = new THREE.Mesh(boxUV(w, WALLH, TH, 2), turfMat); m.position.set(0, WALLH / 2, -d + TH / 2); m.castShadow = m.receiveShadow = true; g.add(m); P.walls.push(m); allHouseMeshes.push(m);
      const bt = new THREE.Mesh(triGeo(w - 0.6, ridge - WALLH - 0.1), turfMat); bt.scale.z = TH / 0.25; bt.position.set(0, WALLH, -d); bt.castShadow = true; g.add(bt); P.walls.push(bt); }
    if (!wooden && walls) { const m = new THREE.Mesh(boxUV(w, WALLH, TH, 2), turfMat); m.position.set(0, WALLH / 2, -TH / 2); m.castShadow = m.receiveShadow = true; g.add(m); const ft = new THREE.Mesh(triGeo(w - 0.6, ridge - WALLH - 0.1), turfMat); ft.scale.z = TH / 0.25; ft.position.set(0, WALLH, -TH); g.add(ft); }
    if (roof) { const run = w / 2 + 0.35, rise = ridge - WALLH, L = Math.hypot(run, rise), ang = Math.atan2(rise, run);
      for (const s of [-1, 1]) { const m = new THREE.Mesh(boxUV(L + 0.2, 0.42, d + 0.5, 2), roofMat); m.position.set(s * run / 2, WALLH + rise / 2 + 0.15, -d / 2 + 0.1); m.rotation.z = -s * ang; m.castShadow = m.receiveShadow = true; g.add(m); P.roofs.push(m); allHouseMeshes.push(m); } }
    if (wooden) { const f = new THREE.Group(); g.add(f); P.front = f;
      const r = new THREE.Mesh(boxUV(w - 0.2, WALLH, 0.25, 1.6), plankMat); r.position.set(0, WALLH / 2, -0.12); r.castShadow = true; f.add(r);
      const tg = triGeo(w - 0.2, ridge - WALLH + 0.05); const tm = new THREE.Mesh(tg, plankMat); tm.position.set(0, WALLH, -0.25); tm.castShadow = true; f.add(tm);
      kit.box(f, [1.0, 1.75, 0.06], 0, [0, 0, 0.03], { material: darkMat }); kit.box(f, [1.2, 0.12, 0.08], 0, [0, 1.8, 0.03], { material: whiteMat });
      for (const s of [-1, 1]) { kit.box(f, [0.8, 0.8, 0.06], 0, [s * 1.7, 1.05, 0.03], { material: whiteMat }); kit.box(f, [0.62, 0.62, 0.08], 0, [s * 1.7, 1.14, 0.03], { material: kit.mat(0x2c3640) }); }
      kit.box(f, [0.6, 0.6, 0.06], 0, [0, WALLH + 0.7, 0.03], { material: whiteMat }); kit.box(f, [0.44, 0.44, 0.08], 0, [0, WALLH + 0.78, 0.03], { material: kit.mat(0x2c3640) });
      // white barge boards along the gable
      const run = (w - 0.2) / 2, rise = ridge - WALLH + 0.05, L = Math.hypot(run, rise), ang = Math.atan2(rise, run);
      for (const s of [-1, 1]) { const b = kit.box(f, [L + 0.3, 0.16, 0.08], 0, [s * run / 2, WALLH + rise / 2, 0.06], { material: whiteMat, center: true }); b.rotation.z = -s * ang; }
    }
    return P;
  }

  // ---------------- the farm: thirteen houses ----------------
  const farm = new THREE.Group(); scene.add(farm);
  const FRONT_X = [-18, -12, -6, 0, 6, 12], FR = [4.3, 4.8, 4.5, 4.6, 4.9, 4.2];
  const houses = [];   // {P, order}
  FRONT_X.forEach((x, i) => { if (i === 3) return; const P = makeHouse({ w: 6, d: 9, ridge: FR[i] }); P.g.position.set(x, 0, 0); farm.add(P.g); houses.push({ P, ord: [2, 0, 1, -1, 3, 4][i] }); });
  [[-12, -10, 8, 4.4], [-6, -10, 8, 4.7], [6, -10, 8, 4.6], [12, -10, 8, 4.3], [-6, -19, 6, 4.2], [6, -19, 6, 4.3]].forEach(([x, z, d, r], k) => { const P = makeHouse({ w: 6, d, ridge: r, wooden: false }); P.g.position.set(x, 0, z); farm.add(P.g); houses.push({ P, ord: 5 + k }); });
  { const P = makeHouse({ w: 6.5, d: 19, ridge: 4.9, wooden: false }); P.g.rotation.y = -Math.PI / 2; P.g.position.set(-9.5, 0, -29); farm.add(P.g); houses.push({ P, ord: 11, bad: true }); }
  // passage roof (low turf corridor) and filler turf between houses
  const passage = new THREE.Group(); farm.add(passage);
  { const m = new THREE.Mesh(boxUV(3.2, 2.7, 17, 2), turfMat); m.position.set(0, 1.35, -17.5); passage.add(m); m.castShadow = m.receiveShadow = true; allHouseMeshes.push(m);
    const top = new THREE.Mesh(boxUV(3.6, 0.4, 17.4, 2), roofMat); top.position.set(0, 2.85, -17.5); passage.add(top); }
  const filler = new THREE.Group(); farm.add(filler);
  { const L = [[-9, -14, 0.8, 18], [9, -14, 0.8, 18], [-3, -14, 3, 8], [3, -14, 3, 8], [-12, -22, 6, 6], [12, -22, 6, 6]];
    L.forEach(([x, z, w, d]) => { const m = new THREE.Mesh(boxUV(w, 2.2, d, 2), turfMat); m.position.set(x, 1.1, z); m.castShadow = m.receiveShadow = true; filler.add(m); const tp = new THREE.Mesh(boxUV(w + 0.2, 0.3, d + 0.2, 2), roofMat); tp.position.set(x, 2.35, z); filler.add(tp); }); }
  // grass tufts on every roof (detail for close shots)
  const tuftGeo = new THREE.ConeGeometry(0.09, 0.4, 4); tuftGeo.translate(0, 0.2, 0);
  const tuftMat = new THREE.MeshStandardMaterial({ color: 0x7aa64a, roughness: 1 });

  // ---------------- demo house (front centre): instanced herringbone walls ----------------
  const DEMO = new THREE.Group(); scene.add(DEMO);
  const DW = 6, DD = 9, DR = 4.6, WC = DW / 2 - TH / 2;
  const SEGS = [{ a: [-WC, 0], b: [-WC, -DD + TH], n: [-1, 0] }, { a: [WC, 0], b: [WC, -DD + TH], n: [1, 0] }, { a: [-DW / 2, -DD + TH / 2], b: [DW / 2, -DD + TH / 2], n: [0, -1] }];
  const NCOURSE = 5, BLK = 0.38, STR = 0.08;   // block course height, strengur strip height
  const wedge = new THREE.BoxGeometry(0.6, 0.24, 0.52); { const P = wedge.attributes.position; for (let i = 0; i < P.count; i++) if (P.getX(i) > 0) P.setY(i, P.getY(i) * 0.55); wedge.computeVertexNormals(); }
  const BL = [];
  SEGS.forEach((sg, si) => { const dx = sg.b[0] - sg.a[0], dz = sg.b[1] - sg.a[1], L = Math.hypot(dx, dz), n = Math.floor(L / 0.36), ry = Math.atan2(-dz, dx);
    for (let c = 0; c < NCOURSE; c++) for (let k = 0; k < n; k++) for (const face of [1, -1]) { const f = (k + 0.5) / n;
      BL.push({ si, c, k, n, face, x: sg.a[0] + dx * f + sg.n[0] * face * 0.33, z: sg.a[1] + dz * f + sg.n[1] * face * 0.33, y: c * (BLK + STR) + BLK / 2, ry, lean: (c % 2 ? 0.7 : -0.7) * face * (si === 2 ? -1 : 1), v: ((k * 37 + c * 11 + si * 5) % 17) / 17 }); } });
  const blocks = inst(DEMO, wedge, sodMat, BL.length);
  { const col = new THREE.Color(); BL.forEach((b, i) => blocks.setColorAt(i, col.setHSL(0.09, 0.3, 0.75 + b.v * 0.25))); blocks.instanceColor.needsUpdate = true; }
  const cores = SEGS.map(sg => { const dx = sg.b[0] - sg.a[0], dz = sg.b[1] - sg.a[1], L = Math.hypot(dx, dz); const m = new THREE.Mesh(new THREE.BoxGeometry(L, 1, 0.42).translate(0, 0.5, 0), soilMat); m.position.set((sg.a[0] + sg.b[0]) / 2, 0, (sg.a[1] + sg.b[1]) / 2); m.rotation.y = Math.atan2(-dz, dx); DEMO.add(m); return m; });
  const strips = []; SEGS.forEach(sg => { const dx = sg.b[0] - sg.a[0], dz = sg.b[1] - sg.a[1], L = Math.hypot(dx, dz);
    for (let c = 0; c < NCOURSE; c++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, STR, TH + 0.04).translate(0.5, 0, 0), new THREE.MeshStandardMaterial({ map: grassTexture(20 + c, [104, 120, 60], 300), roughness: 1 })); m.position.set(sg.a[0], c * (BLK + STR) + BLK + STR / 2, sg.a[1]); m.rotation.y = Math.atan2(-dz, dx); m.userData.L = L; m.userData.c = c; m.castShadow = true; DEMO.add(m); strips.push(m); } });
  const demoTop = WALLH;
  // back gable (turf) + roof + front for the demo
  const demoP = makeHouse({ w: DW, d: DD, ridge: DR, walls: false }); DEMO.add(demoP.g); demoP.front.position.z = 0.4;
  const demoBack = new THREE.Mesh(triGeo(DW - 0.6, DR - WALLH - 0.1), turfMat); demoBack.scale.z = TH / 0.25; demoBack.position.set(0, WALLH, -DD); DEMO.add(demoBack);
  // timber frame
  const frame = new THREE.Group(); DEMO.add(frame);
  const posts = []; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const p = kit.box(frame, [0.18, WALLH, 0.18], 0, [s * (WC - TH / 2 - 0.15), 0, -0.8 - k * 2.3], { material: timberMat }); posts.push(p); }
  const rafters = []; { const run = DW / 2 - 0.3, rise = DR - WALLH - 0.1, L = Math.hypot(run, rise), ang = Math.atan2(rise, run);
    for (let k = 0; k < 5; k++) for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(L, 0.14, 0.14), timberMat); m.position.set(s * run / 2, WALLH + rise / 2, -0.5 - k * 1.85); m.rotation.z = -s * ang; m.castShadow = true; frame.add(m); rafters.push(m); }
    const rb = kit.box(frame, [0.18, 0.18, DD - 0.4], 0, [0, DR - 0.15, -DD / 2], { material: timberMat, center: true }); rafters.push(rb);
    for (const s of [-1, 1]) { const wp = kit.box(frame, [0.16, 0.16, DD - 0.4], 0, [s * (WC - TH / 2 - 0.15), WALLH, -DD / 2], { material: timberMat, center: true }); rafters.push(wp); } }
  // heavy beam that squashes the bare walls (S9)
  const beam = new THREE.Group(); DEMO.add(beam); kit.box(beam, [DW + 0.6, 0.45, 0.45], 0, [0, 0, 0], { material: woodMat, center: true }); beam.position.set(0, 9, -4.5);
  // roof grass blades (grow in S12)
  const NRB = 1400, rblades = inst(DEMO, tuftGeo, tuftMat, NRB, false);
  const RB = []; { const r = rng(61), run = DW / 2 + 0.35, rise = DR - WALLH; for (let i = 0; i < NRB; i++) { const s = i % 2 ? 1 : -1, f = r(), z = -0.1 - r() * (DD + 0.2); if (Math.abs(z - (-1.4)) < 0.6) { i--; continue; } RB.push([s * run * (1 - f), WALLH + rise * f + 0.38, z, r()]); } }
  // warm hearth glow + wind/snow for the cutaway
  const glow = new THREE.PointLight(0xffa850, 0, 12, 1.6); glow.position.set(0, 1.2, -4); DEMO.add(glow);
  const hearth = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffb060 })); hearth.position.set(0, 0.3, -4); DEMO.add(hearth);
  // farmer who squeezes in (S14)
  const farmer = folk(kit, scene, 0x4a4038, 0.3, { legsC: 0x3a3028, hair: 0x6a4a2a });
  // dimension bracket for the thick wall
  const brk = new THREE.Group(); DEMO.add(brk);
  { const bm = new THREE.MeshBasicMaterial({ color: 0xffe08a, depthTest: false }); for (const [w, x] of [[TH + 0.2, 0], [0.06, -TH / 2 - 0.1], [0.06, TH / 2 + 0.1]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, x === 0 ? 0.06 : 0.4, 0.06), bm); m.position.set(x, 0, 0); m.renderOrder = 8; brk.add(m); } brk.position.set(WC, WALLH + 0.35, 0.25); }

  // ---------------- naive stone hut (S2-S3) ----------------
  const SH = []; { const r = rng(3); const sw = 4.2, sd = 4.6; for (let c = 0; c < 7; c++) for (let k = 0; k < 4 * 6; k++) { const side = Math.floor(k / 6), f = (k % 6 + 0.5 + (c % 2) * 0.5) / 6.5; let x, z; if (side === 0) { x = -sw / 2 + f * sw; z = 0; } else if (side === 1) { x = sw / 2; z = -f * sd; } else if (side === 2) { x = sw / 2 - f * sw; z = -sd; } else { x = -sw / 2; z = -sd + f * sd; }
      if (side === 0 && c < 4 && Math.abs(x) < 0.6) continue; SH.push({ p: [x, 0.3 + c * 0.6, z - 2], ry: side % 2 ? Math.PI / 2 : 0, v: r(), c }); }
    for (let k = 0; k < 10; k++) { const a = k / 10; SH.push({ p: [lerp(-2.1, 2.1, a), 4.5, -2], ry: 0, v: r(), c: 7, mer: k % 2 }); } }
  const hutStones = inst(scene, new THREE.BoxGeometry(0.78, 0.56, 0.7), rockMat, SH.length);
  { const col = new THREE.Color(); SH.forEach((s, i) => hutStones.setColorAt(i, col.setHSL(0.1, 0.05, 0.6 + s.v * 0.3))); hutStones.instanceColor.needsUpdate = true; }
  // driftwood + imported crates (S3)
  const logs = []; for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.22 + k * 0.02, 0.28, 3.4 + (k % 3) * 0.7, 7), driftMat); m.castShadow = true; scene.add(m); logs.push(m); }
  const crates = []; for (let k = 0; k < 3; k++) { const m = kit.box(scene, [1, 0.8, 0.8], 0, [0, 0, 0], { material: woodMat, center: true }); crates.push(m); }
  const ship = new THREE.Group(); scene.add(ship);
  { kit.box(ship, [5, 1.0, 1.6], 0x5a4030, [0, 0, 0]); const mast = kit.box(ship, [0.15, 5, 0.15], 0x5a4030, [0, 1, 0]); const sail = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3), new THREE.MeshStandardMaterial({ color: 0xece4d0, side: THREE.DoubleSide })); sail.position.set(0, 3.6, 0); sail.rotation.y = Math.PI / 2; ship.add(sail); }

  // ---------------- meadow, spade, sod block (S4-S6) ----------------
  const CUT = V3(17, 0, 12);
  const NGB = 1800, gblades = inst(scene, new THREE.ConeGeometry(0.05, 0.55, 3).translate(0, 0.27, 0), new THREE.MeshStandardMaterial({ color: 0x86a850, roughness: 1 }), NGB, false);
  const GB = []; { const r = rng(77); for (let i = 0; i < NGB; i++) { let x, z; if (i < 1100) { x = 20 + r() * 9; z = 24 - r() * 16; } else { x = CUT.x - 4 + r() * 8; z = CUT.z - 4 + r() * 8; } if (Math.abs(x - CUT.x) < 0.8 && Math.abs(z - CUT.z) < 0.5) { x += 1.6; } GB.push([x, z, r(), 0.6 + r() * 0.9]); } }
  { const col = new THREE.Color(), r = rng(78); for (let i = 0; i < NGB; i++) gblades.setColorAt(i, col.setHSL(0.2 + r() * 0.07, 0.4 + r() * 0.2, 0.32 + r() * 0.2)); gblades.instanceColor.needsUpdate = true; }
  const spade = new THREE.Group(); scene.add(spade);
  { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.2, 6), woodMat); h.position.y = 0.85; spade.add(h); kit.box(spade, [0.36, 0.06, 0.06], 0x6a4a30, [0, 1.42, 0]); const bl = kit.box(spade, [0.26, 0.3, 0.03], 0, [0, 0.0, 0], { material: kit.mat(0x9aa0a6, { metalness: 0.6 }) }); }
  const sod = new THREE.Group(); scene.add(sod);
  { const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.24, 0.3), [sodMat, sodMat, roofMat, soilMat, sodMat, sodMat]); m.castShadow = true; sod.add(m);
    for (let k = 0; k < 14; k++) { const rr = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.004, 0.18 + (k % 4) * 0.06, 4), kit.mat(0xd8c8a0)); rr.position.set(-0.26 + (k % 7) * 0.085, -0.12 - (0.09 + (k % 4) * 0.03), k < 7 ? 0.06 : -0.06); sod.add(rr); } }
  const cutHole = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.02, 0.32), darkMat); cutHole.position.set(CUT.x, 0.02, CUT.z); scene.add(cutHole);
  const cutLines = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.03, 0.34), new THREE.MeshBasicMaterial({ color: 0x2a1c10, wireframe: true })); cutLines.position.set(CUT.x, 0.03, CUT.z); scene.add(cutLines);
  const bigWedge = new THREE.Mesh(wedge, sodMat); bigWedge.castShadow = true; scene.add(bigWedge);
  const ruler = new THREE.Group(); scene.add(ruler);
  { const rm = new THREE.MeshBasicMaterial({ color: 0xffe08a, depthTest: false }); const bar = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.015, 0.015), rm); bar.renderOrder = 8; ruler.add(bar); for (const s of [-1, 1]) { const tk = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.08, 0.015), rm); tk.position.x = s * 0.3; tk.renderOrder = 8; ruler.add(tk); } }

  // ---------------- rebuild panel on the west end wall (S16) ----------------
  const RP = []; for (let c = 0; c < 5; c++) for (let k = 0; k < 16; k++) RP.push({ c, k, z: -0.9 - k * 0.45, y: c * (BLK + STR) + BLK / 2, lean: c % 2 ? 0.7 : -0.7, v: ((k * 13 + c * 7) % 11) / 11 });
  const oldB = inst(scene, wedge, sodMat, RP.length), newB = inst(scene, wedge, sodMat, RP.length);
  const RX = -21 - 0.05;
  const crew = []; for (let k = 0; k < 2; k++) crew.push(folk(kit, scene, [0x5a5048, 0x3e4a52][k], k, { legsC: 0x3a3028 }));

  // ---------------- animals + people ----------------
  const flock = []; { const r = rng(42); for (let k = 0; k < 12; k++) { const s = sheep(kit, scene, k % 4 === 3 ? 0x4a3a30 : 0xeeeae0); s.position.set(40 + r() * 30, 0, -10 + r() * 30); s.rotation.y = r() * 6; s.userData.s = r() * 6; flock.push(s); } }
  const herd = []; { const cs = [0x8a5a36, 0xd8c8a8, 0x3a2a20, 0xa07040, 0x6a4a3a]; for (let k = 0; k < 5; k++) { const h = horse(kit, scene, cs[k]); herd.push(h); } }
  const folks = []; for (let k = 0; k < 7; k++) folks.push(folk(kit, scene, [0x4a4038, 0x3e4a52, 0x5a3a30, 0x6a6458, 0x2e3a44, 0x7a6a58, 0x4a3a2e][k], k * 1.1, { legsC: 0x3a3028 }));
  // hook: running sheep along the lane
  const hookFlock = []; for (let k = 0; k < 5; k++) { const s = sheep(kit, scene); hookFlock.push(s); }

  // ---------------- Gus, club, pebble, pin ----------------
  const gus = kit.pigeon(scene, 0.4); gus.visible = false;
  const club = new THREE.Group(); gus.add(club); { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 5), woodMat); sh.position.y = -0.65; club.add(sh); kit.box(club, [0.22, 0.1, 0.1], 0x5a3e26, [0.06, -1.35, 0]); } club.position.set(0.35, 0.9, -0.38);
  const pebble = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), whiteMat); pebble.castShadow = true; scene.add(pebble);
  const pin = new THREE.Group(); scene.add(pin);
  { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 5), whiteMat); pole.position.y = 0.35; pin.add(pole); const fl = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([V3(0, 0.7, 0), V3(0.28, 0.6, 0), V3(0, 0.5, 0)]), new THREE.MeshBasicMaterial({ color: 0xffc23a, side: THREE.DoubleSide })); pin.add(fl); pin.userData.flag = fl;
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.1, 12), darkMat); hole.rotation.x = -Math.PI / 2; hole.position.y = 0.01; pin.add(hole); }
  // roof slope helper on demo roof: f=0 eave .. 1 ridge, side s
  const RUN = DW / 2 + 0.35, RISE = DR - WALLH;
  const roofPt = (s, f, z) => V3(s * RUN * (1 - f), WALLH + RISE * f + 0.36, z);
  const ANG = Math.atan2(RISE, RUN);
  const GZ = -1.4;
  pin.position.copy(roofPt(-1, 0.3, GZ)); pin.rotation.z = ANG; pin.visible = false;

  // ---------------- snow / rain particles ----------------
  const NSN = 500, snow = inst(scene, new THREE.SphereGeometry(0.035, 5, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), NSN, false);
  const SN = []; { const r = rng(91); for (let i = 0; i < NSN; i++) SN.push([r(), r(), r()]); }
  const NRn = 500, rain = inst(scene, new THREE.BoxGeometry(0.03, 0.9, 0.03), kit.mat(0xdfeaf4, { transparent: true, opacity: 0.7 }), NRn, false);
  const RN = []; { const r = rng(71); for (let i = 0; i < NRn; i++) RN.push([r() * 2 - 1, r(), r() * 2 - 1]); }
  const windLines = []; for (let k = 0; k < 8; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.04, 0.04), new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.8, depthWrite: false })); scene.add(m); windLines.push(m); }
  const stormTex = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#5f6770'); gr.addColorStop(0.6, '#8f979e'); gr.addColorStop(1, '#a0a6aa'); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();

  // x-ray passage (S15)
  const xr = new THREE.Group(); scene.add(xr);
  const xMat = new THREE.MeshBasicMaterial({ color: 0xffc860, transparent: true, opacity: 0.85, depthTest: false, depthWrite: false });
  { const tube = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.6, 27), xMat); tube.position.set(0, 1.0, -13.5); tube.renderOrder = 5; xr.add(tube);
    const bad = new THREE.Mesh(new THREE.BoxGeometry(17, 2.0, 4.2), new THREE.MeshBasicMaterial({ color: 0xff9a50, transparent: true, opacity: 0.6, depthTest: false, depthWrite: false })); bad.position.set(0, 1.1, -29); bad.renderOrder = 5; xr.add(bad); xr.userData.bad = bad; }
  const NDOT = 14, dots = inst(xr, new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true }), NDOT, false); dots.renderOrder = 6;

  // ---------------- overlays ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    ice: lab('ICELAND', { color: '#cfeaff' }), trees: lab('FEW TREES', { color: '#ffcf7a' }),
    glaum: lab('GLAUMBÆR', { color: '#c8ff8a' }), north: lab('NORTH ICELAND', { color: '#fff2c8' }),
    plan: lab('THE OBVIOUS PLAN', { color: '#fff2c8' }), stone: lab('STONE HOUSE', { color: '#e8e8e8' }),
    scarce: lab('STONE IS SCARCE', { color: '#ff9a7a' }), drift: lab('DRIFTWOOD', { color: '#ffe2a8' }), imp: lab('OR IMPORTED', { color: '#fff2c8' }),
    twist: lab('ENDLESS GRASS', { color: '#c8ff8a' }),
    turf: lab('TURF', { color: '#c8ff8a' }), roots: lab('SOIL + TANGLED ROOTS', { color: '#fff2c8' }),
    klo: lab('KLÖMBRUHNAUS', { color: '#ffcf7a' }), cm: lab('60 CM', { color: '#fff2c8' }),
    herr: lab('HERRINGBONE', { color: '#ffcf7a' }),
    str: lab('STRENGUR', { color: '#c8ff8a' }), m1: lab('≈ 1 M STRIPS', { color: '#fff2c8' }),
    soft: lab('TOO SOFT', { color: '#ff9a7a' }),
    frame: lab('TIMBER FRAME', { color: '#ffcf7a' }), wrap: lab('TURF WRAPS AROUND', { color: '#c8ff8a' }),
    thick: lab('1 M+ THICK', { color: '#ffcf7a' }), wind: lab('WIND STAYS OUT', { color: '#cfeaff' }),
    grow: lab('A ROOF THAT GROWS', { color: '#c8ff8a' }),
    one: lab('ONE ROOM', { color: '#fff2c8' }), h13: lab('13 HOUSES', { color: '#ffcf7a' }),
    g6: lab('6 WOODEN GABLES', { color: '#fff2c8' }), pass: lab('INNER PASSAGE', { color: '#ffcf7a' }), bad: lab('BAÐSTOFA', { color: '#ffb27a' }),
    eat: lab('RAIN + FROST', { color: '#cfeaff' }), y20: lab('REBUILT EVERY ~20 YEARS', { color: '#ffcf7a' }),
    y47: lab('LIVED IN UNTIL 1947', { color: '#ffcf7a' }),
    title: lab('GLAUMBÆR'), sub: lab('North Iceland'), sub2: lab('turf over timber', { color: '#fff2c8' }),
  };
  const B = { hole: kit.bubble(scene, 'Hole in one!', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  [...Object.values(Lb), B.hole, B.next].forEach(o => (o.visible = false));

  // ---------------- key times ----------------
  const iceT = wt(/island/i, 0, 1.6), treeT = wt(/trees/i, 0, 2.6);
  const glT = wt(/glo|glau/i, 1, 0.5), northT = wt(/north/i, 1, 2.4);
  const planT = wt(/obvious/i, 2, 0.3), stoneT = wt(/stone/i, 2, 1.6);
  const scarceT = wt(/scarce/i, 3, 1.4), driftT = wt(/driftwood/i, 3, 2.6), impT = wt(/imported/i, 3, 3.4);
  const twistT = wt(/endless/i, 4, 1.6), grassyT = wt(/grassy/i, 4, 2.6);
  const sliceT = wt(/slice/i, 5, 0.8), turfT = wt(/turf/i, 5, 2.0), rootT = wt(/roots/i, 5, 3.6);
  const kloT = wt(/clum|klo/i, 6, 1.0), cmT = wt(/60|sixty/i, 6, 2.4), taperT = wt(/tapers/i, 6, 3.6);
  const leftT = wt(/left/i, 7, 0.8), rightT = wt(/right/i, 7, 1.6), herrT = wt(/herring/i, 7, 2.8);
  const strT = wt(/string|streng/i, 8, 0.8), m1T = wt(/meter|metre/i, 8, 2.4);
  const softT = wt(/soft/i, 9, 1.0), roofT9 = wt(/roof/i, 9, 2.2);
  const frameT = wt(/frame/i, 10, 1.0), wrapT = wt(/wraps/i, 10, 2.4);
  const thickT = wt(/thick/i, 11, 1.6), windT = wt(/wind/i, 11, 2.6);
  const funT = wt(/roof/i, 12, 1.4), sproutT = wt(/sprouts/i, 12, 3.0);
  const golfT = wt(/golf/i, 13, 1.6), sinkT = wt(/sinks/i, 13, 2.2), h1T = wt(/one/i, 13, 3.0), ridgeT = wt(/ridge/i, 13, 3.8);
  const roomT = wt(/room/i, 14, 1.2), h13T = wt(/13|thirteen/i, 14, 2.4);
  const g6T = wt(/gables/i, 15, 1.0), passT = wt(/passage/i, 15, 2.6), badT = wt(/bath|stove/i, 15, 3.8);
  const rainT = wt(/rain/i, 16, 0.4), eatT = wt(/eat/i, 16, 1.2), y20T = wt(/20|twenty/i, 16, 3.6);
  const y47T = wt(/1947|nineteen/i, 17, 2.4);
  const DEMO_ON = T0(2);

  let skyTex = null;
  const GP = V3(-10, 1.12, 15);       // Gus on the yard wall for the ending

  on(t => {
    // ----- light: day, storm, golden -----
    const gold = prog(t, T0(17) - 0.3, 1.4);
    if (skyTex && scene.background !== skyTex) scene.background = skyTex;
    setGolden(gold); skyTex = scene.background;
    const stormK = t >= T0(16) && t < T0(17) ? clamp(Math.min(prog(t, T0(16), 0.4), 1 - prog(t, y20T - 0.2, 0.8))) : 0;
    if (stormK > 0.5) scene.background = stormTex;
    sun.intensity = lerp(2.5, 0.6, stormK); hemi.intensity = lerp(1.5 - 0.5 * gold, 1.0, stormK);
    if (stormK > 0) { scene.fog.color.set('#9aa2a8').lerp(new THREE.Color(style.PALETTE.skyHorizon), 1 - stormK); scene.fog.near = lerp(260, 50, stormK); scene.fog.far = lerp(1400, 420, stormK); }
    else { scene.fog.near = 260; scene.fog.far = 1400; if (gold < 0.001) scene.fog.color.set(style.PALETTE.skyHorizon); }
    let focus = [0, 0, -8];
    if (t < T0(1)) focus = [HOOK.x, 0, HOOK.z1]; else if (t >= T0(4) && t < T0(7)) focus = [CUT.x, 0, CUT.z];
    sun.target.position.set(...focus); sun.position.set(focus[0] + 110 + 100 * gold, 190 - 130 * gold, focus[2] + 130);

    // ----- hook sheep, flock, horses, cars -----
    hookFlock.forEach((s, k) => { const v = t < T0(1); s.visible = v; if (!v) return; const z = HOOK.z0 - 10 - k * 6 - t * 5.5; s.position.set(HOOK.x + (k % 2 ? 2.2 : -2.4) + Math.sin(t * 3 + k) * 0.3, Math.abs(Math.sin(t * 9 + k)) * 0.18, z); s.rotation.y = Math.PI / 2; s.userData.graze(t, k); });
    flock.forEach((s, k) => s.userData.graze(t, s.userData.s));
    herd.forEach((h, k) => { const a = t * 0.05 + k * 1.2; const x = 40 + Math.sin(a) * 14 + k * 3, z = 30 + Math.cos(a) * 8; h.position.set(x - 70, 0, z); h.rotation.y = Math.atan2(Math.sin(a) * 8, Math.cos(a) * 14); h.userData.walk(t, true); });
    cars.forEach((c, k) => { const dirn = k % 2 ? 1 : -1, c0 = ((t * 0.03 + k / 5) % 1); c.position.set(dirn > 0 ? lerp(-260, 260, c0) : lerp(260, -260, c0), 0, 70 + dirn * 1.5); c.rotation.y = dirn > 0 ? 0 : Math.PI; });

    // ----- stone hut (S2) then scattered (S3) -----
    const hutOn = t >= T0(2) - 0.05 && t < T0(4);
    hutStones.visible = hutOn;
    if (hutOn) { const sc = t >= T0(3) ? prog(t, scarceT - 0.3, 1.0, ease.in) : 0;
      SH.forEach((s, i) => { const tc = T0(2) + 0.15 + s.c * ((stoneT + 0.6 - T0(2)) / 8) + s.v * 0.15; const k = t < tc ? 0 : clamp((t - tc) / 0.2);
        const drop = (1 - k) * 3; const fly = sc * (0.6 + s.v); dm.position.set(s.p[0] * (1 + fly * 1.5), s.p[1] + drop + fly * 4 * (1 - fly * 0.7), s.p[2] + fly * 2 * (s.v - 0.5) * 4); dm.rotation.set(fly * 4 * s.v, s.ry + fly * 3, 0); dm.scale.setScalar(Math.max(0.001, k * (1 - clamp(sc * 1.2 - s.v * 0.3)))); dm.updateMatrix(); hutStones.setMatrixAt(i, dm.matrix); });
      hutStones.instanceMatrix.needsUpdate = true; }
    const s3 = t >= T0(3) && t < T0(4);
    logs.forEach((m, k) => { m.visible = s3; if (!s3) return; const kk = prog(t, driftT - 0.4 + k * 0.12, 0.9, ease.out); m.position.set(lerp(14, -1.5 + k * 0.7, kk), 0.25, -0.5 - k * 0.9); m.rotation.set(Math.PI / 2, 0, 0); m.rotation.z = (1 - kk) * 6 + k * 0.2; m.rotation.order = 'YXZ'; m.rotation.y = 0.15 * k; });
    crates.forEach((m, k) => { m.visible = s3; if (!s3) return; const kk = pk(t, impT - 0.2 + k * 0.15, 0.4); m.position.set(3.4 + k * 1.15, 0.4 + (1 - kk) * 4, -2.2 + (k % 2) * 0.9); m.scale.setScalar(Math.max(0.001, kk)); });
    ship.visible = false;

    // ----- meadow blades sway (S4-S6) -----
    const gbOn = t >= T0(4) && t < T0(7);
    gblades.visible = gbOn;
    if (gbOn) { for (let i = 0; i < NGB; i++) { const [x, z, v, h] = GB[i]; dm.position.set(x, 0, z); dm.rotation.set(Math.sin(t * 3 + x * 0.6 + v * 2) * 0.25, v * 6, Math.sin(t * 2.4 + z * 0.5) * 0.3 + 0.15); dm.scale.set(1, h, 1); dm.updateMatrix(); gblades.setMatrixAt(i, dm.matrix); } gblades.instanceMatrix.needsUpdate = true; }
    // spade + sod
    const s5 = t >= T0(5) && t < T0(6);
    spade.visible = s5; cutLines.visible = s5 || (t >= T0(6) && t < T0(7)); cutHole.visible = t >= T0(5) && t < T0(7) && t > rootT - 0.6;
    if (s5) { const nCut = 4, cutEnd = turfT + 0.4; const ph = clamp((t - (sliceT - 0.2)) / (cutEnd - sliceT + 0.2)); const ci = Math.min(nCut - 1, Math.floor(ph * nCut)), cu = (ph * nCut) % 1;
      const corners = [[0.3, 0.16], [-0.3, 0.16], [-0.3, -0.16], [0.3, -0.16]]; const [cx, cz] = corners[ci];
      const lift = prog(t, rootT - 0.9, 0.8, ease.out);
      const down = t < cutEnd ? Math.sin(cu * Math.PI) : 0;
      spade.position.set(CUT.x + cx, 0.55 - down * 0.4 + lift * 0.2, CUT.z + cz); spade.rotation.set(0, ci * Math.PI / 2, 0.2 - down * 0.15);
      cutLines.scale.set(clamp(ph * 1.2), 1, 1); }
    const sodOn = t >= T0(5) && t < T0(6);
    sod.visible = sodOn;
    if (sodOn) { const lift = prog(t, rootT - 0.9, 0.9, ease.out); sod.position.set(CUT.x, 0.1 + lift * 1.1, CUT.z); sod.rotation.set(lift * 0.35, lift * 0.6, lift * 0.25); }
    const s6 = t >= T0(6) && t < T0(7);
    bigWedge.visible = ruler.visible = s6;
    if (s6) { bigWedge.position.set(CUT.x, 1.3 + Math.sin(t * 2) * 0.04, CUT.z); bigWedge.rotation.set(0.3, (t - T0(6)) * 1.3, 0.12); const tp = prog(t, taperT - 0.2, 0.6); bigWedge.scale.set(1, 1 + 0.25 * Math.sin(tp * Math.PI), 1);
      ruler.position.set(CUT.x, 1.02, CUT.z + 0.32); ruler.scale.setScalar(Math.max(0.001, pk(t, cmT - 0.1)));  }

    // ----- demo house -----
    const demoOn = t >= T0(7) - 0.01;
    DEMO.visible = demoOn;
    if (demoOn) {
      const squash = t >= T0(9) && t < T0(10) ? prog(t, softT - 0.1, 0.5, ease.out) : (t >= T0(10) ? 1 - prog(t, T0(10) + 0.2, 0.6) : 0);
      const blkStart = T0(7) + 0.15, blkEnd = herrT + 0.3;
      BL.forEach((b, i) => { const tc = blkStart + b.c * ((blkEnd - blkStart) / NCOURSE) + (b.k / b.n) * 0.25; const k = t < tc ? 0 : clamp((t - tc) / 0.22);
        const yy = b.y * (1 - 0.35 * squash) + (1 - k) * 2.5; const bul = 1 + 0.25 * squash * (b.c < 3 ? 1 : 0.4);
        const sg = SEGS[b.si], off = b.face * (bul - 1) * 0.4;
        dm.position.set(b.x + sg.n[0] * off, yy, b.z + sg.n[1] * off);
        dm.rotation.set(0, b.ry, 0); dm.rotateZ(b.lean); const kk = Math.max(0.001, k); dm.scale.set(kk, kk * (1 - 0.3 * squash), kk * bul); dm.updateMatrix(); blocks.setMatrixAt(i, dm.matrix); });
      blocks.instanceMatrix.needsUpdate = true;
      const coreK = clamp((t - blkStart) / (blkEnd - blkStart));
      cores.forEach(m => (m.scale.y = Math.max(0.001, coreK * WALLH * (1 - 0.35 * squash))));
      strips.forEach(m => { const c = m.userData.c; const s0 = t < T0(8) ? 0 : prog(t, strT - 0.3 + c * 0.35, 0.6, ease.out); m.visible = s0 > 0.001; m.scale.set(Math.max(0.001, m.userData.L * s0), 1, 1); m.position.y = (c * (BLK + STR) + BLK + STR / 2) * (1 - 0.35 * squash); });
      // beam (S9 only)
      beam.visible = t >= T0(9) && t < T0(10);
      if (beam.visible) { const k = prog(t, T0(9) + 0.1, softT - T0(9) + 0.1, ease.in); beam.position.y = lerp(8, WALLH * (1 - 0.35 * squash) + 0.25, k); beam.rotation.z = squash * 0.06; }
      // frame (S10+)
      frame.visible = t >= T0(10);
      if (frame.visible) { posts.forEach((p, k) => { const kk = pk(t, T0(10) + 0.15 + k * 0.08, 0.35); p.scale.set(1, Math.max(0.001, kk), 1); }); rafters.forEach((r, k) => r.scale.setScalar(Math.max(0.001, pk(t, frameT + 0.1 + k * 0.05, 0.35)))); }
      // roof + front + back gable (S12+), turf back gable with walls
      demoBack.visible = t >= T0(10); if (demoBack.visible) demoBack.scale.y = Math.max(0.001, prog(t, wrapT - 0.3, 0.7));
      demoP.roofs.forEach((m, k) => { const v = t >= T0(12); m.visible = v; if (v) { const kk = prog(t, T0(12) + 0.1 + k * 0.25, 0.6, ease.out); m.position.y = WALLH + RISE / 2 + 0.15 + (1 - kk) * 5; } });
      demoP.front.visible = t >= T0(12) && t > sproutT + 0.2 || t >= T0(13);
      rblades.visible = t >= T0(12);
      if (rblades.visible) { const gk = prog(t, funT, sproutT - funT + 0.6); for (let i = 0; i < NRB; i++) { const [x, y, z, v] = RB[i]; const s = x > 0 ? 1 : -1; dm.position.set(x, y, z); dm.rotation.set(Math.sin(t * 3 + z + v * 5) * 0.2, v * 6, s * -ANG * 0.5 + Math.sin(t * 2.5 + v * 4) * 0.15); dm.scale.set(1, Math.max(0.001, gk * (0.35 + v * 0.45)), 1); dm.updateMatrix(); rblades.setMatrixAt(i, dm.matrix); } rblades.instanceMatrix.needsUpdate = true; }
      const cut = t >= T0(11) && t < T0(12);
      glow.intensity = cut ? 6 * prog(t, T0(11) + 0.2, 0.6) : (t >= T0(17) ? 3 : 0); hearth.visible = cut;
      brk.visible = cut; if (cut) brk.scale.setScalar(Math.max(0.001, pk(t, thickT - 0.15)));
    }
    // ----- farmer squeezes in (S14) -----
    const s14 = t >= T0(14) && t < T0(15);
    farmer.visible = s14 || t >= T0(17);
    if (s14) { const k = prog(t, T0(14), roomT - T0(14) + 0.1); farmer.position.set(0.0, 0, lerp(4, 0.35, k)); farmer.rotation.y = Math.PI / 2; farmer.userData.walk(t, k < 1); if (k >= 1) { farmer.userData.body.position.x = -0.1 + 0.08 * Math.sin(t * 14); farmer.userData.arms.forEach(a => (a.rotation.z = 2.6)); } }
    // ----- farm cluster -----
    const popT = o => roomT + 0.1 + o * ((h13T + 0.5 - roomT) / 12);
    const farmOn = t >= T0(14);
    farm.visible = farmOn;
    if (farmOn) { houses.forEach(h => { const k = t >= T0(15) ? 1 : pk(t, popT(h.ord), 0.4); h.P.g.visible = k > 0.001; h.P.g.scale.set(Math.max(0.001, k), Math.max(0.001, k), Math.max(0.001, k)); });
      const fk = t >= T0(15) ? 1 : pk(t, popT(12), 0.4); passage.scale.y = filler.scale.y = Math.max(0.001, fk); passage.visible = filler.visible = fk > 0.001; }
    // x-ray passage
    xr.visible = t >= passT - 0.3 && t < T0(16);
    if (xr.visible) { const k = prog(t, passT - 0.3, 0.6); xMat.opacity = 0.85 * k; xr.userData.bad.material.opacity = 0.6 * prog(t, badT - 0.3, 0.5);
      for (let i = 0; i < NDOT; i++) { const f = ((i / NDOT) + t * 0.18) % 1; dm.position.set(0, 1.0, lerp(0.5, -27, f)); dm.rotation.set(0, 0, 0); dm.scale.setScalar(k); dm.updateMatrix(); dots.setMatrixAt(i, dm.matrix); } dots.instanceMatrix.needsUpdate = true; }
    // ----- rebuild panel (S16) -----
    const s16 = t >= T0(16) && t < T0(17);
    oldB.visible = newB.visible = s16;
    crew.forEach(c => (c.visible = s16));
    if (s16) { const wet = prog(t, rainT, 0.8), frost = prog(t, eatT - 0.1, 0.6), col = new THREE.Color(), ncol = new THREE.Color();
      RP.forEach((b, i) => { const fall = clamp((t - (eatT + 0.4) - (4 - b.c) * 0.12 - b.v * 0.3) / 0.7); const gone = fall >= 1;
        dm.position.set(RX - 0.2 - fall * 1.2, Math.max(0.12, b.y - fall * fall * b.y * 1.1), b.z); dm.rotation.set(0, -Math.PI / 2, 0); dm.rotateZ(b.lean * (1 - fall * 0.8)); dm.rotateX(fall * 1.2 * (b.v - 0.5)); dm.scale.setScalar(gone ? 0.001 : 1 - fall * 0.3); dm.updateMatrix(); oldB.setMatrixAt(i, dm.matrix);
        oldB.setColorAt(i, col.setRGB(1, 1, 1).lerp(new THREE.Color(0x5a5048), wet * 0.6).lerp(new THREE.Color(0xf4f8ff), frost * 0.55 * (1 - fall)));
        const tr = y20T - 0.9 + b.c * 0.22 + (b.k / 16) * 0.2, nk = t < tr ? 0 : clamp((t - tr) / 0.22);
        dm.position.set(RX - 0.2, b.y + (1 - nk) * 1.5, b.z); dm.rotation.set(0, -Math.PI / 2, 0); dm.rotateZ(b.lean); dm.scale.setScalar(Math.max(0.001, nk)); dm.updateMatrix(); newB.setMatrixAt(i, dm.matrix); newB.setColorAt(i, ncol.setHSL(0.18, 0.35, 0.85 + b.v * 0.15)); });
      oldB.instanceMatrix.needsUpdate = newB.instanceMatrix.needsUpdate = true; oldB.instanceColor.needsUpdate = newB.instanceColor.needsUpdate = true;
      crew.forEach((c, k) => { const on2 = t > y20T - 1.4; c.visible = on2; c.position.set(RX - 1.4 - k * 0.3, 0, -2.5 - k * 3.2 + Math.sin(t * 2 + k) * 0.3); c.rotation.y = 0; c.userData.walk(t, false); c.userData.arms[0].rotation.z = 1.3 + 0.7 * Math.sin(t * 7 + k); c.userData.arms[1].rotation.z = 1.0 + 0.5 * Math.sin(t * 7 + k + 1); }); }
    // ----- people in the yard (S17+) -----
    folks.forEach((p, k) => { const v = t >= T0(17); p.visible = v; if (!v) return; const lane = 2.5 + (k % 3) * 1.8, c = ((t * 0.05 + k / 7) % 1); const x = k % 2 ? lerp(-22, 16, c) : lerp(16, -22, c); p.position.set(x, 0, lane); p.rotation.y = k % 2 ? 0 : Math.PI; p.userData.walk(t, true); });

    // ----- Gus golf (S13) -----
    let gOn = false;
    const gag = t >= T0(13) - 0.05 && t < T0(14);
    pin.visible = gag; pebble.visible = gag; club.visible = gag;
    if (gag) { gOn = true; gus.scale.setScalar(0.7);
      const GPr = roofPt(1, 0.18, GZ); gus.position.copy(GPr);
      const swingT = sinkT - 0.15, swing = t < swingT ? -0.9 * prog(t, golfT - 0.4, 0.6) : lerp(-0.9, 1.0, prog(t, swingT, 0.18, ease.out));
      club.rotation.set(0, 0, swing);
      const cheer = t > h1T + 0.1;
      gus.rotation.set(0, Math.PI + (cheer ? 0.9 * prog(t, h1T + 0.1, 0.3) : 0), cheer ? 0 : 0.1);
      gus.position.y += cheer ? Math.abs(Math.sin((t - h1T) * 8)) * 0.25 : 0;
      gus.userData.flap(t, cheer);
      // pebble: up the +x slope, over the ridge, down to the cup on the -x slope
      const pf = clamp((t - swingT - 0.05) / (h1T - swingT - 0.05));
      let P; if (pf <= 0) P = roofPt(1, 0.14, GZ + 0.25).add(V3(-0.25, 0, 0)); else if (pf < 0.6) { const f = lerp(0.14, 1, pf / 0.6); P = roofPt(1, f, GZ + 0.25 - pf * 0.4); } else { const f = lerp(1, 0.3, (pf - 0.6) / 0.4); P = roofPt(-1, f, GZ + 0.01 - (1 - (pf - 0.6) / 0.4) * 0.0); P.z = lerp(GZ + 0.01, GZ, (pf - 0.6) / 0.4); P.y += Math.sin(clamp((pf - 0.6) / 0.4) * Math.PI) * 0.25; }
      if (pf >= 1) P = roofPt(-1, 0.3, GZ).add(V3(0, -0.05, 0));
      pebble.position.copy(P);
      pin.userData.flag.rotation.y = Math.sin(t * 6) * 0.3 + (t > h1T ? Math.sin(t * 20) * 0.4 : 0);
    }
    // ----- ending: Gus on the yard wall, turned to the lens -----
    if (t >= T0(19)) { gOn = true; gus.scale.setScalar(0.5);
      const k = prog(t, T0(19), 0.7, ease.out);
      gus.position.set(GP.x + lerp(-2.0, 0, k), GP.y + lerp(1.6, 0, k), GP.z + lerp(1.0, 0, k));
      const c = camera.position; const yaw = Math.atan2(-(c.z - GP.z), c.x - GP.x);
      gus.rotation.set(0, yaw + 0.55 + Math.sin(t * 2.1) * 0.08 * (k >= 1), 0);
      const burst = k >= 0.98 && t > T0(19) + 1.0 && t < timing.duration - 1.0 && ((t - T0(19) - 1.0) % 0.7) < 0.3;
      gus.userData.flap(t, k < 0.98 || burst); }
    gus.visible = gOn;

    // ----- snow (hook + cutaway) and rain (S16) -----
    const snowOn = t < T0(1) || (t >= T0(11) && t < T0(12));
    snow.visible = snowOn;
    if (snowOn) { const c = camera.position, look = V3(); camera.getWorldDirection(look); const cx = c.x + look.x * 6, cy = c.y, cz = c.z + look.z * 6;
      for (let i = 0; i < NSN; i++) { const [a, b, e] = SN[i]; const x = cx - 8 + ((a * 16 + t * 6) % 16), y = cy + 4 - ((b * 8 + t * 1.6) % 8), z = cz - 8 + e * 16; dm.position.set(x, Math.max(0.05, y), z); dm.rotation.set(0, 0, 0); dm.scale.setScalar(1); dm.updateMatrix(); snow.setMatrixAt(i, dm.matrix); } snow.instanceMatrix.needsUpdate = true; }
    windLines.forEach((m, k) => { const v = t >= T0(11) && t < T0(12); m.visible = v; if (!v) return; const f = ((t * 0.9 + k / 8) % 1); const z = -1.5 - (k % 4) * 2; const x = WC + 6 - f * 5.2; const hit = x < WC + TH / 2 + 0.9; m.position.set(hit ? WC + TH / 2 + 0.9 + (WC + TH / 2 + 0.9 - x) * 0.5 : x, 0.6 + (k % 3) * 0.6 + (hit ? (WC + TH / 2 + 0.9 - x) * 0.9 : 0), z); m.rotation.z = hit ? -0.9 : 0; m.material.opacity = 0.8 * (1 - f * 0.6); });
    const rainOn = s16 && t < y20T - 0.4;
    rain.visible = rainOn;
    if (rainOn) { const c = camera.position, look = V3(); camera.getWorldDirection(look); const cx = c.x + look.x * 8, cy = c.y, cz = c.z + look.z * 8;
      for (let i = 0; i < NRn; i++) { const [rx, ry, rz] = RN[i]; const y = cy + 9 - (((ry * 18 + t * 22) % 18)); let px = cx + rx * 9, pz = cz + rz * 9; const dx = px - c.x, dz = pz - c.z, dd = Math.hypot(dx, dz); if (dd < 2.5) { px = c.x + dx / dd * 2.5; pz = c.z + dz / dd * 2.5; } dm.position.set(px, y, pz); dm.rotation.set(0, 0, 0.12); dm.scale.setScalar(1); dm.updateMatrix(); rain.setMatrixAt(i, dm.matrix); }
      rain.instanceMatrix.needsUpdate = true; }
  });

  // ---------------- screen-space overlays ----------------
  const fit = (o, frac) => { const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y); return Math.min(frac, 0.82 * (9 / 16) / a); };
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, fit(o, frac * 1.2), pk(t, a)); else o.visible = false; };
  const ASP = 9 / 16;
  const post = (t, cam) => {
    const TY = 1.05, T2 = TY - 0.42;
    shown(Lb.ice, t, Math.max(0.12, iceT - 0.3), T0(1), 0, TY, 0.1, cam);
    shown(Lb.trees, t, treeT - 0.2, T0(1), 0, T2, 0.085, cam);
    shown(Lb.glaum, t, glT - 0.1, T0(2), 0, TY, 0.1, cam);
    shown(Lb.north, t, northT - 0.2, T0(2), 0, T2, 0.08, cam);
    shown(Lb.plan, t, planT - 0.1, T0(3), 0, TY, 0.1, cam);
    shown(Lb.stone, t, stoneT - 0.2, T0(3), 0, T2, 0.09, cam);
    shown(Lb.scarce, t, scarceT - 0.2, T0(4), 0, TY, 0.1, cam);
    shown(Lb.drift, t, driftT - 0.2, impT - 0.15, 0, T2, 0.09, cam);
    shown(Lb.imp, t, impT - 0.15, T0(4), 0, T2, 0.09, cam);
    shown(Lb.twist, t, twistT - 0.2, T0(5), 0, TY, 0.1, cam);
    shown(Lb.turf, t, turfT - 0.1, T0(6), 0, TY, 0.11, cam);
    shown(Lb.roots, t, rootT - 0.3, T0(6), 0, T2, 0.08, cam);
    shown(Lb.klo, t, kloT - 0.1, T0(7), 0, TY, 0.1, cam);
    shown(Lb.cm, t, cmT - 0.1, T0(7), 0, T2, 0.1, cam);
    shown(Lb.herr, t, herrT - 0.2, T0(8), 0, TY, 0.1, cam);
    shown(Lb.str, t, strT - 0.1, T0(9), 0, TY, 0.1, cam);
    shown(Lb.m1, t, m1T - 0.2, T0(9), 0, T2, 0.09, cam);
    shown(Lb.soft, t, softT - 0.1, T0(10), 0, TY, 0.1, cam);
    shown(Lb.frame, t, frameT - 0.1, T0(11), 0, TY, 0.1, cam);
    shown(Lb.wrap, t, wrapT - 0.2, T0(11), 0, T2, 0.085, cam);
    shown(Lb.thick, t, thickT - 0.1, T0(12), 0, TY, 0.1, cam);
    shown(Lb.wind, t, windT - 0.2, T0(12), 0, T2, 0.09, cam);
    shown(Lb.grow, t, funT - 0.1, T0(13), 0, TY, 0.1, cam);
    if (t >= h1T && t < T0(14)) { const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.4, 0)); const [hx, hy] = toScreen(hd, cam); screenPlace(B.hole, cam, clamp(hx * ASP - 0.1, -0.75, 0.2), clamp(hy * 1.78 + 0.25, 0.4, 0.95), fit(B.hole, 0.11), pk(t, h1T)); } else B.hole.visible = false;
    shown(Lb.one, t, roomT - 0.2, T0(15), 0, TY, 0.1, cam);
    shown(Lb.h13, t, h13T - 0.1, T0(15), 0, T2, 0.1, cam);
    shown(Lb.g6, t, g6T - 0.2, T0(16), 0, TY, 0.09, cam);
    shown(Lb.pass, t, passT - 0.1, badT - 0.15, 0, T2, 0.09, cam);
    shown(Lb.bad, t, badT - 0.1, T0(16), 0, T2, 0.09, cam);
    shown(Lb.eat, t, rainT - 0.1, T0(17), 0, TY, 0.1, cam);
    shown(Lb.y20, t, y20T - 0.2, T0(17), 0, T2, 0.075, cam);
    shown(Lb.y47, t, y47T - 0.2, T0(18), 0, TY, 0.085, cam);
    shown(Lb.title, t, T0(18) + 0.2, T0(19), 0, 1.28, 0.11, cam);
    shown(Lb.sub, t, T0(18) + 0.7, T0(19), 0, 0.9, 0.06, cam);
    shown(Lb.sub2, t, T0(18) + 1.2, T0(19), 0, 0.64, 0.07, cam);
    if (t >= T0(19) + 0.6) {
      const hd = V3(), bk = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.25, 0)); gus.localToWorld(bk.set(1.1, 1.2, 0));
      let [hx, hy] = toScreen(hd, cam), [bx] = toScreen(bk, cam); hx *= ASP; bx *= ASP;
      const side = bx >= hx ? 1 : -1;
      screenPlace(B.next, cam, clamp(hx + side * 0.13 - (side < 0 ? 0.3 : 0), -0.8, 0.55), Math.min(hy * 1.78 - 0.06, -0.45), 0.1, pk(t, T0(19) + 0.6));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  const fol = (t0, fn) => dir.follow(t0, fn);
  // S0 hook: fast low skim over tussocks and rocks, snow streaming past, chasing running sheep
  fol(0, (t, u) => { const z = lerp(HOOK.z0, HOOK.z0 - 38, u); return { pos: [HOOK.x + Math.sin(t * 2.6) * 0.5, 0.85 + Math.sin(t * 3.4) * 0.22, z], look: [HOOK.x + Math.sin(t * 2.6 + 0.9) * 2.6, 0.5, z - 8] }; });
  // S1 rise over the valley: horses, sheep, mountains
  fol(T0(1), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(56, 40, k), lerp(1.6, 30, k), lerp(26, 60, k)], look: [lerp(52, -5, k), lerp(0.6, 6, k), lerp(8, -40, k)] }; });
  // S2 orbit the stone hut as it stacks up
  fol(T0(2), (t, u) => { const k = ease.linear(u), a = lerp(0.9, 0.2, k); return { pos: [Math.sin(a) * 9, lerp(2.6, 4.2, k), -4.3 + Math.cos(a) * 9], look: [0, 2.0, -4.3] }; });
  // S3 stones fly off; driftwood rolls in; a trade ship sails up behind
  fol(T0(3), (t, u) => { const k = ease.linear(u), a = lerp(1.25, -0.35, k), r = lerp(9, 7, k); return { pos: [1.5 + Math.sin(a) * r, lerp(2.8, 1.7, k), -3 + Math.cos(a) * r], look: [lerp(0.5, 2.5, k), 1.0, -3] }; });
  // S4 skim the waving meadow grass
  fol(T0(4), (t, u) => { const k = ease.linear(u); return { pos: [lerp(29.5, 20.5, k), 0.7 + Math.sin(t * 2.5) * 0.08, lerp(22, 12, k)], look: [lerp(24, 15, k), 0.25, lerp(15, 6, k)] }; });
  // S5 close on the spade cutting and lifting the sod
  fol(T0(5), (t, u) => { const k = ease.cruise(u), a = lerp(0.5, 1.3, k), r = lerp(2.2, 1.8, k); return { pos: [CUT.x + Math.sin(a) * r, lerp(1.3, 1.5, k), CUT.z + Math.cos(a) * r], look: [CUT.x, lerp(0.25, 0.8, k), CUT.z] }; });
  // S6 orbit the floating wedge block
  fol(T0(6), (t, u) => { const k = ease.linear(u), a = lerp(-0.4, 0.5, k), r = lerp(1.9, 1.6, k); return { pos: [CUT.x + Math.sin(a) * r, lerp(1.55, 1.45, k), CUT.z + Math.cos(a) * r], look: [CUT.x, 1.25, CUT.z] }; });
  // S7 track along the east wall as herringbone courses drop in
  fol(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(6.6, 5.8, k), lerp(1.4, 2.4, k), lerp(1.5, -6.5, k)], look: [WC, lerp(0.6, 1.2, k), lerp(-1.5, -7, k)] }; });
  // S8 down the wall top as strengur strips unroll
  fol(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(4.6, 4.2, k), lerp(3.6, 3.2, k), lerp(1.6, -3.8, k)], look: [WC, lerp(1.6, 1.8, k), lerp(-2.5, -8, k)] }; });
  // S9 the beam drops and squashes the walls
  fol(T0(9), (t, u) => { const k = ease.cruise(u), a = lerp(0.75, 0.45, k); return { pos: [Math.sin(a) * 10.5, lerp(4.2, 3.4, k), -4.5 + Math.cos(a) * 10.5], look: [0, 1.6, -4.5] }; });
  // S10 rise inside as the timber frame stands up
  fol(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-1.2, 1.4, k), lerp(1.4, 6.6, k), lerp(2.6, 4.2, k)], look: [0, lerp(2.0, 2.4, k), lerp(-4, -5, k)] }; });
  // S11 cutaway: look into the open front at the thick wall section, wind and snow outside
  fol(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(6.2, 4.6, k), lerp(2.8, 2.5, k), lerp(4.2, 3.4, k)], look: [lerp(2.6, 2.2, k), 1.3, lerp(-0.6, -1.2, k)] }; });
  // S12 orbit as the roof lands and grass sprouts
  fol(T0(12), (t, u) => { const k = ease.cruise(u), a = lerp(0.2, 0.85, k), r = lerp(12.5, 11, k); return { pos: [Math.sin(a) * r, lerp(6.5, 7.5, k), -4.5 + Math.cos(a) * r], look: [0, 3.0, -4.5] }; });
  // S13 Gus golf on the roof, from the front-right
  fol(T0(13), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(2.4, 1.4, k), lerp(5.7, 5.5, k), lerp(6.4, 5.6, k)], look: [lerp(0.6, 0.2, k), lerp(3.9, 4.0, k), GZ] }; });
  // S14 the farmer at the door, then pull up over the popping cluster
  fol(T0(14), (t, u) => { const k = ease.cruise(u), e = prog(t, roomT + 0.2, D(14) - 1.0, ease.inOut); return { pos: [lerp(3, 22, e), lerp(2.2, 30, e), lerp(5.5, 26, e)], look: [lerp(0, -3, e), lerp(1.4, 0, e), lerp(0, -14, e)] }; });
  // S15 slide along the six wooden gables, then rise over the roofs to see the passage
  fol(T0(15), (t, u) => { const k = ease.cruise(u), e = prog(t, passT - 0.6, 1.6, ease.inOut); const sx = lerp(14, -16, k);
    return { pos: [lerp(sx, 2, e), lerp(2.6, 24, e), lerp(7.5, 12, e)], look: [lerp(sx - 3, 0, e), lerp(2.6, 0, e), lerp(0, -16, e)] }; });
  // S16 storm on the west end wall, blocks slump, crew rebuilds
  fol(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-25.6, -24.8, k), lerp(1.9, 1.6, k), lerp(1.2, -5.5, k)], look: [RX, 1.1, lerp(-2.6, -5.2, k)] }; });
  // S17 golden rise over the farm with people in the yard
  fol(T0(17), (t, u) => { const k = ease.linear(u), x = lerp(-22, 12, k); return { pos: [x, lerp(1.9, 6.5, k), lerp(8.5, 13, k)], look: [x - 2, lerp(2.4, 2.8, k), -3] }; });
  // S18 golden hero orbit
  fol(T0(18), (t, u) => { const k = ease.linear(u), a = lerp(1.0, -0.35, k), r = lerp(31, 26, k); return { pos: [-3 + Math.sin(a) * r, lerp(15, 10, k), -10 + Math.cos(a) * r], look: [-3, 2.5, -10] }; });
  // S19 Gus on the yard wall; camera slides alongside at constant distance
  fol(T0(19), (t, u) => {
    const G = GP.clone(); G.y += 0.3;
    const k = ease.linear(u), d = 4.4, a = lerp(0.95, -0.1, k), e = 0.28;
    const fw = V3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    return { pos: G.clone().addScaledVector(fw, d).toArray(), look: G.clone().add(V3(0, 1.0, 0)).toArray() };
  });

  const punchT = [iceT, treeT, glT, stoneT, scarceT, twistT, turfT, kloT, cmT, herrT, strT, softT, frameT, thickT, funT, h1T, h13T, g6T, passT, y20T, y47T, T0(18) + 0.2];
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [iceT, treeT, glT, northT, planT, stoneT, scarceT, driftT, twistT, turfT, rootT, kloT, cmT, herrT, strT, m1T, softT, frameT, wrapT, thickT, windT, funT, roomT, h13T, g6T, passT, badT, rainT, y20T, y47T, T0(18) + 0.2, T0(19) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let i = 0; i < 6; i++) sfx.push({ t: T0(2) + 0.2 + i * 0.35, type: 'thud' });
  for (let i = 0; i < 5; i++) sfx.push({ t: T0(7) + 0.2 + i * (herrT + 0.3 - T0(7) - 0.2) / 5, type: 'thud' });
  sfx.push({ t: softT, type: 'thud' }, { t: sinkT - 0.15, type: 'pop' }, { t: h1T, type: 'ding' }, { t: y20T, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
