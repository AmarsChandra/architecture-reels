// Nijo Castle (Ninomaru Palace) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): east = +x, south = +z. Six palace halls step diagonally from SE (hall 0, the big entrance hall) to NW.
// Hall 0's south veranda corridor (z 32..34.4, floor y 0.94) is the close "nightingale floor" set.
// Outer ring of walls + moat around the compound, inner ring to the west, east gate at x = OUT.x1.
// Two detached sets far away: the painted-screen interior (S8) and the under-floor x-ray macro (S12).
import { instBoxes, withFollow, hudPlace, aimAt, frustumGeo, soldier, stoneTexture, tileTexture, tatamiTexture, shojiTexture, goldScreenTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const DEBUG_GUS = false;
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  Object.assign(sun.shadow.camera, { left: -120, right: 120, top: 120, bottom: -120 }); sun.shadow.camera.updateProjectionMatrix();
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4, nth = 0) => { const ws = W.filter(x => x.s >= T0(i) - 0.05 && x.s < (S[i + 1] ? S[i + 1].t0 : END) && re.test(x.w)); return ws[nth] ? ws[nth].s : T0(i) + d; };
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const sidx = t => { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 1e-6) k = i; return k; };
  const seg = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

  // ---------------- key word times ----------------
  const wCreep = wAt(/creep/i, 0, 1.6), wUnheard0 = wAt(/unheard/i, 0, 3.2);
  const wGuard = wAt(/guard/i, 1, 2.0), wDoor = wAt(/door/i, 1, 2.8);
  const wSleepy = wAt(/sleepy/i, 2, 1.4), wArmy = wAt(/army/i, 2, 3.0);
  const wTwo = wAt(/two|^2/i, 3, 2.2), wMoats3 = wAt(/moats/i, 3, 3.3);
  const w20 = wAt(/20|twenty/i, 4, 1.3), w10b = wAt(/10|ten/i, 4, 3.4, 1), wTall = wAt(/tall/i, 4, 4.0);
  const w1603 = wAt(/1603|sixteen/i, 5, 1.2);
  const wTwist = wAt(/twist/i, 6, 0.5), wSix = wAt(/six|^6/i, 6, 2.6), wDiag = wAt(/diagonal/i, 6, 3.8);
  const w33 = wAt(/33|thirty/i, 7, 0.1), w800 = wAt(/800|eight/i, 7, 1.4), wCorr = wAt(/corridor/i, 7, 3.6);
  const wPainted = wAt(/painted/i, 8, 1.4), wGlide = wAt(/glide/i, 8, 3.4);
  const wSilent = wAt(/silent/i, 9, 3.2);
  const wFloor = wAt(/floor/i, 10, 1.8), wAlarm = wAt(/alarm/i, 10, 2.6);
  const wChirp = wAt(/chirp/i, 11, 1.4), wNight = wAt(/nightingale/i, 11, 3.2);
  const wClamps = wAt(/clamps/i, 12, 1.3), wNails = wAt(/nails/i, 12, 2.0), wFlex = wAt(/flexes/i, 12, 2.9), wSqueak = wAt(/squeak/i, 12, 4.0);
  const wPurpose = wAt(/purpose/i, 13, 0.6), wUnheard = wAt(/unheard/i, 13, 3.4);
  const wBack = wAt(/backwards/i, 14, 1.2), wLeaving = wAt(/leaving/i, 14, 2.6), wAnyway = wAt(/anyway/i, 14, 3.6);
  const w1626 = wAt(/1626|sixteen/i, 15, 1.6), wShape = wAt(/shape/i, 15, 3.8);
  const wWorld = wAt(/world/i, 16, 0.6), wSing = wAt(/sing/i, 16, 3.2);

  // ---------------- palette + materials ----------------
  const C = { wood: 0x6b4529, woodD: 0x4a2f1c, plaster: 0xf4f2ec, stone: 0x9a958c, grass: 0x8fbf6a, gravel: 0xe6dcc4, deck: 0x8a6440 };
  const stoneTex = stoneTexture();
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0xffffff, roughness: 0.95, flatShading: true });
  const roofMat = new THREE.MeshStandardMaterial({ map: tileTexture(), color: 0xffffff, roughness: 0.7 });
  const plasterMat = kit.mat(C.plaster, { roughness: 0.8 });
  const capMat = kit.mat(0x4e5560);
  const woodMat = kit.mat(C.wood, { roughness: 0.85 });
  const darkWood = kit.mat(C.woodD, { roughness: 0.85 });
  const goldMat = kit.mat(0xe0b040, { unique: true, metalness: 0.5, roughness: 0.35, emissive: 0x8a6010, emissiveIntensity: 0.2 });
  const shojiBase = shojiTexture();
  const shojiMat = len => { const t = shojiBase.clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, Math.round(len / 1.8)), 1); return new THREE.MeshStandardMaterial({ map: t, color: 0xffffff, roughness: 0.9 }); };
  const tatBase = tatamiTexture();
  const tatMat = (w, d) => { const t = tatBase.clone(); t.needsUpdate = true; t.repeat.set(w / 3.6, d / 3.6); return new THREE.MeshStandardMaterial({ map: t, color: 0xffffff, roughness: 0.95 }); };

  // ---------------- ground, hills, garden ----------------
  kit.plane(scene, [3200, 3200], C.grass, [0, -0.3, 0]);
  const OUT = { x0: -175, x1: 100, z0: -105, z1: 85 }, OH = 8, OMW = 16;     // outer ring (wall line), wall height, moat width
  const IN = { x0: -160, x1: -85, z0: -70, z1: 5 }, IH = 7, IMW = 10;       // inner ring (west)
  const yard = kit.box(scene, [OUT.x1 - OUT.x0, 0.1, OUT.z1 - OUT.z0], C.gravel, [(OUT.x0 + OUT.x1) / 2, -0.05, (OUT.z0 + OUT.z1) / 2]); yard.castShadow = false;
  const hillMat = kit.mat(0x6f9468, { roughness: 1 }), rH = rng(9);
  for (let k = 0; k < 30; k++) {
    const a = k / 30 * Math.PI * 2, R = 700 + rH() * 200, h = 90 + rH() * 120;
    if (Math.sin(a) > 0.6 && Math.cos(a) > -0.2) continue;       // keep the south-east (hero view direction) more open
    const m = new THREE.Mesh(new THREE.ConeGeometry(160 + rH() * 90, h, 7), hillMat); m.position.set(Math.sin(a) * R, h / 2 - 4, -Math.cos(a) * R); m.rotation.y = rH() * 3; scene.add(m);
  }
  // pond garden south-west of the palace
  const pond = new THREE.Mesh(new THREE.CircleGeometry(1, 20), kit.mat(0x5d9db5, { roughness: 0.3, metalness: 0.1 })); pond.scale.set(16, 10, 1); pond.rotation.x = -Math.PI / 2; pond.position.set(-22, 0.09, 22); scene.add(pond);
  const rG = rng(21);
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8 + rG() * 1.2, 0), kit.mat(0x8f8a80)); r.position.set(-22 + Math.cos(a) * 16.5, 0.4, 22 + Math.sin(a) * 10.5); r.castShadow = true; scene.add(r); }
  const pine = (x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); kit.box(g, [0.5 * s, 3 * s, 0.5 * s], 0x5a3e2a, [0, 0, 0]); for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.SphereGeometry(1.6 * s - k * 0.3 * s, 8, 6), kit.mat(0x2f5f36)); c.scale.y = 0.45; c.position.set((k - 1) * 1.1 * s, (2.8 + k * 0.9) * s, (k % 2 - 0.5) * 0.8 * s); c.castShadow = true; g.add(c); } return g; };
  [[-40, 20], [-6, 34], [-36, 36], [-50, 6], [-8, 14], [60, 50], [70, -20], [-70, 40], [-60, -70], [20, -50], [50, -60], [-100, 40], [-120, 60], [80, 60]].forEach(([x, z], i) => pine(x, z, 1 + (i % 3) * 0.25));
  const rT = rng(5);
  for (let k = 0; k < 140; k++) {   // trees outside the moat (old city)
    const a = rT() * Math.PI * 2, R = 240 + rT() * 160; kit.tree(scene, [Math.sin(a) * R - 40, 0, Math.cos(a) * R], 1.8 + rT() * 1.5);
  }

  // ---------------- modern city (only from S16) ----------------
  const town = new THREE.Group(); scene.add(town); town.visible = false;
  kit.city(town, [-520, 150, 380, 480], { seed: 12, minH: 6, maxH: 30, cell: 22, fill: 0.75 });
  kit.city(town, [-520, -480, 380, -170], { seed: 13, minH: 6, maxH: 30, cell: 22, fill: 0.75 });
  kit.city(town, [-520, -170, -240, 150], { seed: 14, minH: 6, maxH: 26, cell: 22, fill: 0.7 });
  kit.city(town, [165, -170, 420, 150], { seed: 15, minH: 6, maxH: 26, cell: 22, fill: 0.7 });
  const roadZ = 128; kit.box(town, [1000, 0.05, 12], 0x5e6166, [0, 0.03, roadZ]);
  const cars = []; for (let n = 0; n < 18; n++) cars.push({ c: kit.car(town, [0, 0, 0], style.PALETTE.cars[n % 7]), x0: n * 53, v: n % 2 ? 11 : -9, z: roadZ + (n % 2 ? 3 : -3) });
  on(t => { if (!town.visible) return; cars.forEach(c => { const x = -500 + (((c.x0 + c.v * t) % 1000) + 1000) % 1000; c.c.position.set(x, 0, c.z); c.c.rotation.y = c.v > 0 ? 0 : Math.PI; }); });

  // ---------------- walls + moats ----------------
  const ringOuter = new THREE.Group(), ringInner = new THREE.Group(); scene.add(ringOuter, ringInner);
  const waterMat = kit.mat(0x5a98b0, { roughness: 0.25, metalness: 0.15 });
  const moatWater = [];
  const GZ = 22, GAP = 7;     // east gate centre z and half gap
  function ring(parent, R, H, MW, gate) {
    const sides = [
      { a: [R.x0, R.z1], b: [R.x1, R.z1], n: [0, 1] }, { a: [R.x0, R.z0], b: [R.x1, R.z0], n: [0, -1] },
      { a: [R.x1, R.z0], b: [R.x1, R.z1], n: [1, 0] }, { a: [R.x0, R.z0], b: [R.x0, R.z1], n: [-1, 0] }];
    const segs = [];
    sides.forEach(sd => {
      if (gate && sd.n[0] === 1) { segs.push({ ...sd, b: [R.x1, GZ - GAP] }, { ...sd, a: [R.x1, GZ + GAP] }); } else segs.push(sd);
    });
    segs.forEach(sd => {
      const alongX = sd.n[1] !== 0, len = alongX ? Math.abs(sd.b[0] - sd.a[0]) : Math.abs(sd.b[1] - sd.a[1]);
      const cx = (sd.a[0] + sd.b[0]) / 2, cz = (sd.a[1] + sd.b[1]) / 2;
      const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = alongX ? 0 : Math.PI / 2; parent.add(g);
      const geo = frustumGeo(len / 2 + 3.2, 3.6, len / 2 + 1.6, 1.4, H);
      const m = new THREE.Mesh(geo, stoneMat); m.castShadow = m.receiveShadow = true; m.position.y = -0.8; g.add(m);
      kit.box(g, [len + 3, 2.2, 0.8], 0, [0, H - 0.8, 0], { material: plasterMat });
      kit.box(g, [len + 3.2, 0.35, 1.5], 0, [0, H + 1.4, 0], { material: capMat });
      // moat strip on the outside + low outer bank
      const nx = sd.n[0], nz = sd.n[1];
      const wlen = len + (gate && !alongX ? 0 : 2 * MW + 7.2);
      const w = new THREE.Mesh(new THREE.PlaneGeometry(alongX ? wlen : MW, alongX ? MW : wlen), waterMat); w.rotation.x = -Math.PI / 2;
      w.position.set(cx + nx * (3.6 + MW / 2), 0.06, cz + nz * (3.6 + MW / 2)); w.receiveShadow = true; scene.add(w); moatWater.push({ w, parent });
      const bank = kit.box(scene, alongX ? [wlen, 1.0, 1.2] : [1.2, 1.0, wlen], 0, [cx + nx * (3.6 + MW + 0.6), -0.4, cz + nz * (3.6 + MW + 0.6)], { material: stoneMat }); bank.userData.ring = parent;
      moatWater.push({ w: bank, parent, bank: true });
    });
  }
  ring(ringOuter, OUT, OH, OMW, true);
  ring(ringInner, IN, IH, IMW, false);
  // corner turrets on the outer ring (SE + SW)
  for (const [x, z] of [[OUT.x1, OUT.z1], [OUT.x0, OUT.z1]]) {
    const g = new THREE.Group(); g.position.set(x, OH + 0.6, z); ringOuter.add(g);
    kit.box(g, [9, 4.5, 9], 0, [0, 0, 0], { material: plasterMat });
    const r1 = new THREE.Mesh(frustumGeo(6.2, 6.2, 3.6, 3.6, 2.2), roofMat); r1.position.y = 4.5; r1.castShadow = true; g.add(r1);
    kit.box(g, [6.4, 3, 6.4], 0, [0, 6.2, 0], { material: plasterMat });
    const r2 = new THREE.Mesh(frustumGeo(4.8, 4.8, 1.6, 0.3, 3.0), roofMat); r2.position.y = 9.2; r2.castShadow = true; g.add(r2);
  }
  const bridge = kit.box(scene, [OMW + 2, 0.5, GAP * 2 - 1], C.gravel, [OUT.x1 + 3.6 + OMW / 2, -0.2, GZ]);

  // ---------------- east gate (S5 assembles) ----------------
  const gateG = new THREE.Group(); gateG.position.set(OUT.x1, 0, GZ); scene.add(gateG);
  const gatePosts = [], gateTop = new THREE.Group(), gateRoof = new THREE.Group(), gateDoors = [];
  gateG.add(gateTop, gateRoof);
  for (const z of [-5.2, 5.2]) for (const x of [-2.2, 2.2]) gatePosts.push(kit.box(gateG, [1.1, OH + 0.6, 1.1], 0, [x, 0, z], { material: darkWood }));
  kit.box(gateTop, [8, 4.6, 2 * GAP + 6], 0, [0, 0, 0], { material: plasterMat });
  for (let k = -2; k <= 2; k++) kit.box(gateTop, [8.1, 0.9, 1.2], 0, [0, 2.2, k * 3.2], { material: darkWood });
  kit.box(gateTop, [8.4, 0.4, 2 * GAP + 6.4], 0, [0, -0.2, 0], { material: darkWood });
  gateTop.position.y = OH + 0.6;
  { const r = new THREE.Mesh(frustumGeo(6.4, GAP + 6.4, 1.2, GAP + 3.4, 3.6), roofMat); r.castShadow = true; gateRoof.add(r); kit.box(gateRoof, [1.6, 0.9, 2 * GAP + 7], 0, [0, 3.5, 0], { material: roofMat }); }
  gateRoof.position.y = OH + 5.2;
  for (const s of [1, -1]) { const p = new THREE.Group(); p.position.set(2.6, 0, s * 5.0); gateG.add(p); kit.box(p, [0.35, OH - 1, 4.9], 0, [0, 0, -s * 2.45], { material: woodMat }); gateDoors.push({ p, s }); }
  // procession through the gate (S5)
  const proc = []; for (let n = 0; n < 12; n++) proc.push({ p: soldier(kit, scene, [0, 0, 0], [0x7a2f2a, 0x3d4a6b, 0x5b6b4a][n % 3], n * 0.9, { hat: n % 2 === 0, banner: n % 5 === 2 ? 0xf4f2ec : null }), off: n * 2.2, z: GZ + (n % 2 ? 1.1 : -1.1) });
  const oxCart = new THREE.Group(); scene.add(oxCart);
  kit.box(oxCart, [3.2, 1.6, 2.2], 0x3a2418, [-2.4, 1.0, 0]); { const r = new THREE.Mesh(frustumGeo(1.9, 1.3, 1.4, 0.2, 0.8), kit.mat(0x2a1a10)); r.position.set(-2.4, 2.6, 0); oxCart.add(r); }
  for (const s of [1, -1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.2, 14), kit.mat(0x2a1a10)); wh.rotation.x = Math.PI / 2; wh.position.set(-2.4, 1.0, s * 1.25); oxCart.add(wh); }
  kit.box(oxCart, [2.2, 1.1, 1.0], 0x2b2522, [1.0, 0.8, 0]); kit.box(oxCart, [0.7, 0.7, 0.7], 0x2b2522, [2.3, 1.3, 0]);
  for (const x of [0.3, 1.7]) for (const z of [0.3, -0.3]) kit.box(oxCart, [0.2, 0.8, 0.2], 0x2b2522, [x, 0, z]);

  // ---------------- palace halls ----------------
  const FL = 0.9, WALLH = 3.4;
  const HALLS = [
    { x: 30, z: 22, w: 30, d: 20 }, { x: 11, z: 7, w: 18, d: 14 }, { x: -5, z: -7, w: 24, d: 18 },
    { x: -21, z: -19, w: 16, d: 14 }, { x: -34, z: -31, w: 18, d: 14 }, { x: -47, z: -42, w: 14, d: 12 }];
  const palace = new THREE.Group(); scene.add(palace);
  const postList = [];
  const halls = HALLS.map((H, i) => {
    const g = new THREE.Group(); g.position.set(H.x, 0, H.z); palace.add(g);
    kit.box(g, [H.w + 5.8, 0.5, H.d + 5.8], 0xb9b2a4, [0, 0, 0]);
    kit.box(g, [H.w + 4.8, 0.38, H.d + 4.8], C.deck, [0, 0.5, 0]);
    const tat = new THREE.Mesh(new THREE.PlaneGeometry(H.w - 0.6, H.d - 0.6), tatMat(H.w, H.d)); tat.rotation.x = -Math.PI / 2; tat.position.y = FL + 0.02; tat.receiveShadow = true; g.add(tat);
    const mW = shojiMat(H.w), mD = shojiMat(H.d);
    for (const s of [1, -1]) {
      kit.box(g, [H.w, WALLH - 0.9, 0.25], 0, [0, FL, s * H.d / 2], { material: mW });
      kit.box(g, [0.25, WALLH - 0.9, H.d], 0, [s * H.w / 2, FL, 0], { material: mD });
      kit.box(g, [H.w + 0.3, 0.9, 0.35], 0, [0, FL + WALLH - 0.9, s * H.d / 2], { material: plasterMat });
      kit.box(g, [0.35, 0.9, H.d + 0.3], 0, [s * H.w / 2, FL + WALLH - 0.9, 0], { material: plasterMat });
    }
    // room partitions (low, so the cutaway reads as rooms)
    const nr = Math.max(2, Math.round(H.w / 8));
    for (let k = 1; k < nr; k++) kit.box(g, [0.2, WALLH - 0.9, H.d - 0.4], 0, [-H.w / 2 + k * H.w / nr, FL, 0], { material: goldMat });
    kit.box(g, [H.w - 0.4, WALLH - 0.9, 0.2], 0, [0, FL, 0], { material: goldMat });
    // veranda posts
    const hx = H.w / 2 + 2.2, hz = H.d / 2 + 2.2;
    for (let x = -hx; x <= hx + 0.01; x += (2 * hx) / Math.round(2 * hx / 2.4)) for (const z of [-hz, hz]) postList.push({ p: [H.x + x, FL + 1.75, H.z + z], s: [0.28, 3.5, 0.28] });
    for (let z = -hz; z <= hz + 0.01; z += (2 * hz) / Math.round(2 * hz / 2.4)) for (const x of [-hx, hx]) postList.push({ p: [H.x + x, FL + 1.75, H.z + z], s: [0.28, 3.5, 0.28] });
    // roof (lifts off for the cutaway)
    const rg = new THREE.Group(); rg.position.y = FL + WALLH + 0.15; g.add(rg);
    kit.box(rg, [H.w + 5.4, 0.35, H.d + 5.4], 0, [0, -0.2, 0], { material: darkWood });
    const rh = H.d * 0.36 + 1.5;
    const roof = new THREE.Mesh(frustumGeo(H.w / 2 + 3.4, H.d / 2 + 3.4, Math.max(1, H.w / 2 - H.d * 0.18), 0.35, rh), roofMat); roof.castShadow = roof.receiveShadow = true; rg.add(roof);
    const ridgeL = Math.max(2, H.w - H.d * 0.36) + 0.6;
    kit.box(rg, [ridgeL, 0.7, 0.9], 0, [0, rh - 0.1, 0], { material: capMat });
    const orn = []; for (const s of [1, -1]) { const o = kit.box(rg, [0.7, 1.0, 0.7], 0, [s * ridgeL / 2, rh, 0], { material: goldMat }); orn.push(o); }
    return { g, rg, tat, H, rh, orn };
  });
  const posts = instBoxes(palace, woodMat, postList);
  // covered links between consecutive halls (corner to corner)
  const links = new THREE.Group(); palace.add(links);
  for (let i = 1; i < HALLS.length; i++) {
    const A = HALLS[i - 1], B = HALLS[i];
    const x = (A.x - A.w / 2 + B.x + B.w / 2) / 2, z = (A.z - A.d / 2 + B.z + B.d / 2) / 2;
    kit.box(links, [7, 0.38, 7], C.deck, [x, 0.5, z]);
    const r = new THREE.Mesh(frustumGeo(4.5, 4.5, 2, 0.3, 2.2), roofMat); r.position.set(x, FL + WALLH, z); r.castShadow = true; links.add(r);
  }

  // ---------------- hall 0 south corridor: the nightingale floor set ----------------
  const H0 = HALLS[0], CZ0 = H0.z + H0.d / 2, CZ = CZ0 + 1.25, CX0 = H0.x - H0.w / 2 - 2.4, CX1 = H0.x + H0.w / 2 + 2.4;
  const FLT = FL + 0.06;   // top of the boards
  const boardW = 0.32, NB = Math.floor((CX1 - CX0) / boardW);
  const boards = new THREE.InstancedMesh(new THREE.BoxGeometry(boardW - 0.03, 0.06, 2.4), kit.mat(0xffffff, { unique: true, roughness: 0.6 }), NB);
  const BASE_COL = new THREE.Color(0xa07448), GLOW_COL = new THREE.Color(0xffd34a), _c = new THREE.Color();
  { const d = new THREE.Object3D(); for (let i = 0; i < NB; i++) { d.position.set(CX0 + (i + 0.5) * boardW, FL + 0.03, CZ); d.updateMatrix(); boards.setMatrixAt(i, d.matrix); boards.setColorAt(i, _c.copy(BASE_COL).multiplyScalar(0.9 + ((i * 37) % 7) * 0.03)); } }
  boards.receiveShadow = true; scene.add(boards);
  const boardX = i => CX0 + (i + 0.5) * boardW;
  // doors along the hall wall + hanging lanterns along the eave
  const corrG = new THREE.Group(); scene.add(corrG);
  const DOORX = []; for (let k = 0; k < 7; k++) DOORX.push(H0.x - H0.w / 2 + 2.4 + k * 4.2);
  DOORX.forEach(x => { kit.box(corrG, [1.9, 2.4, 0.12], 0, [x, FL, CZ0 + 0.16], { material: darkWood }); kit.box(corrG, [0.12, 0.3, 0.06], 0, [x + 0.6, FL + 1.1, CZ0 + 0.24], { material: goldMat }); });
  const lanterns = [];
  const lanMat = kit.mat(0xfff0c0, { unique: true, emissive: 0xffb050, emissiveIntensity: 0.8 });
  for (let k = 0; k < 7; k++) {
    const piv = new THREE.Group(); piv.position.set(DOORX[k] + 2.1, FL + WALLH + 0.05, CZ + 0.7); scene.add(piv);
    kit.rod(piv, [0, 0, 0], [0, -0.9, 0], 0.02, 0x222222);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.6, 10), lanMat); l.position.y = -1.2; piv.add(l);
    lanterns.push(piv);
  }

  // ---------------- people on the corridor ----------------
  const guards = DOORX.map((x, n) => soldier(kit, scene, [x, FLT, CZ0 + 0.7], 0x3d4a6b, n * 1.3, { hat: true, spear: true }));
  const intruder = soldier(kit, scene, [0, 0, 0], 0x1d1d24, 3, { hat: false, pants: 0x18181e, skin: 0x22222a });
  { const eyes = kit.box(intruder.userData.head, [0.36, 0.05, 0.3], 0xe9d3b0, [0.05, 0.03, 0], { center: true }); eyes.scale.set(0.5, 1, 1.1); eyes.position.x = 0.1; }
  const walker = soldier(kit, scene, [0, 0, 0], 0x8a5a3a, 1, { hat: false });
  const tourists = []; for (let n = 0; n < 8; n++) tourists.push(kit.person(scene, [0, 0, 0], 1));
  const wakeGuards = [guards[1], guards[5]];

  // ---------------- chirp effect: expanding rings + little rising notes at each step ----------------
  const chirps = [];
  const stepChirps = (ta, tb, period, P, phase = 0) => { for (let t = ta + phase; t < tb; t += period) { const p = P(t); chirps.push({ t, x: p[0], z: p[1] }); } };
  const ringGeo = new THREE.RingGeometry(0.18, 0.26, 28), noteGeo = new THREE.OctahedronGeometry(0.09, 0);
  const NPOOL = 28, ringPool = [], notePool = [];
  for (let k = 0; k < NPOOL; k++) {
    const r = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffe36a, transparent: true, depthWrite: false, side: THREE.DoubleSide })); r.rotation.x = -Math.PI / 2; r.visible = false; scene.add(r); ringPool.push(r);
    const g = new THREE.Group(); g.visible = false; scene.add(g);
    for (let j = 0; j < 3; j++) { const m = new THREE.Mesh(noteGeo, kit.mat(0xffd23a, { emissive: 0xffb000, emissiveIntensity: 0.6 })); m.position.set((j - 1) * 0.16, j * 0.1, (j % 2) * 0.1); g.add(m); }
    notePool.push(g);
  }
  // movers on the corridor (x along the corridor, z across). Functions of t, defined over their sentence.
  const pIntr0 = t => [lerp(40.5, 31, clamp((t - 0.2) / (T1(0) - 0.2))), CZ - 0.2];
  const pIntr9 = t => [lerp(38, 27, clamp((t - T0(9)) / (T1(9) - T0(9)))), CZ - 0.1];
  const kFreeze = t => clamp((t - T0(13)) / 1.3);
  const pIntr13 = t => [lerp(33.5, 31.2, kFreeze(t)), CZ - 0.1];
  const pWalk = t => [lerp(17, 31, clamp((t - T0(10) - 0.6) / (T1(11) - T0(10) - 0.6))), CZ + 0.1];
  const pGus = t => [lerp(37.5, 29.5, clamp((t - T0(14) - 0.2) / (T1(14) - T0(14) - 0.4))), CZ + 0.05];
  stepChirps(0.25, T1(0), 0.42, pIntr0);
  stepChirps(T0(10) + 0.7, T1(11), 0.4, pWalk);
  stepChirps(T0(13) + 0.05, T0(13) + 1.3, 0.32, pIntr13);
  stepChirps(T0(14) + 0.3, T1(14) - 0.2, 0.34, pGus);
  stepChirps(T0(16) + 0.2, T1(16), 0.5, t => [lerp(16, 44, ((t - T0(16)) * 0.08) % 1), CZ - 0.4]);
  for (let n = 0; n < 8; n += 2) stepChirps(T0(18) + 0.1 + n * 0.07, END, 0.55, t => [lerp(16, 44, ((t - T0(16)) * 0.08 + n / 8) % 1), CZ - 0.4]);
  function updChirps(t) {
    let k = 0;
    for (const c of chirps) {
      const d = t - c.t; if (d < 0 || d > 0.85 || k >= NPOOL) continue;
      const r = ringPool[k], n = notePool[k]; k++;
      r.visible = true; r.position.set(c.x, FLT + 0.02, c.z); r.scale.setScalar(1 + d * 6); r.material.opacity = 1 - d / 0.85;
      n.visible = d < 0.7; n.position.set(c.x + 0.2, FLT + 0.3 + d * 1.6, c.z); n.rotation.y = d * 6; n.scale.setScalar(ease.back(clamp(d / 0.2)) * (1 - clamp((d - 0.5) / 0.2)));
    }
    for (; k < NPOOL; k++) { ringPool[k].visible = false; notePool[k].visible = false; }
  }

  // ---------------- interior set (S8): enfilade of rooms with gold sliding screens ----------------
  const IX = 900, IZ = 900;
  const interior = new THREE.Group(); interior.position.set(IX, 0, IZ); scene.add(interior); interior.visible = false;
  const RL = 7, RW = 7.2, RHt = 3.4, NR = 5;
  { const f = new THREE.Mesh(new THREE.PlaneGeometry(RL * NR, RW), tatMat(RL * NR, RW)); f.rotation.x = -Math.PI / 2; interior.add(f);
    const cTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#3a2616'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#c9a35a'; g.fillRect(4, 4, 56, 56); g.fillStyle = '#9a6a3a'; g.fillRect(12, 12, 40, 40); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(RL * NR / 1.2, RW / 1.2); return t; })();
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(RL * NR, RW), new THREE.MeshStandardMaterial({ map: cTex, roughness: 0.8 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = RHt + 0.6; interior.add(ceil);
    // side walls of gold screens + plaster frieze, end wall
    const sideTex = goldScreenTexture(3); sideTex.repeat.set(NR * 2, 1);
    for (const s of [1, -1]) {
      const wl = new THREE.Mesh(new THREE.PlaneGeometry(RL * NR, RHt), new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.5, metalness: 0.2 })); wl.position.set(0, RHt / 2, s * RW / 2); wl.rotation.y = s > 0 ? Math.PI : 0; interior.add(wl);
      const fr = new THREE.Mesh(new THREE.PlaneGeometry(RL * NR, 0.6), kit.mat(0xf1e6c8)); fr.position.set(0, RHt + 0.3, s * RW / 2); fr.rotation.y = s > 0 ? Math.PI : 0; interior.add(fr);
      for (let k = 0; k <= NR * 4; k++) kit.box(interior, [0.08, RHt, 0.08], 0, [-RL * NR / 2 + k * RL / 4, 0, s * (RW / 2 - 0.05)], { material: darkWood });
    }
    const endW = new THREE.Mesh(new THREE.PlaneGeometry(RW, RHt + 0.6), new THREE.MeshStandardMaterial({ map: goldScreenTexture(9), roughness: 0.5 })); endW.position.set(-RL * NR / 2, (RHt + 0.6) / 2, 0); endW.rotation.y = Math.PI / 2; interior.add(endW);
  }
  const screenRows = [];
  for (let r = 1; r < NR; r++) {
    const x = RL * NR / 2 - r * RL, row = [];
    kit.box(interior, [0.25, 0.25, RW], 0, [x, RHt, 0], { material: darkWood });
    for (let k = 0; k < 4; k++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, RHt, RW / 4));
      p.material = [new THREE.MeshStandardMaterial({ map: goldScreenTexture(r * 4 + k), roughness: 0.5, metalness: 0.2 }), new THREE.MeshStandardMaterial({ map: goldScreenTexture(r * 4 + k + 50), roughness: 0.5, metalness: 0.2 }), darkWood, darkWood, darkWood, darkWood];
      p.position.set(x + (k % 2 ? 0.1 : -0.1), RHt / 2, -RW / 2 + RW / 8 + k * RW / 4); interior.add(p);
      row.push({ p, z0: p.position.z, dir: k < 2 ? -1 : 1, k });
    }
    screenRows.push({ row, r });
  }
  interior.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  const intLight = new THREE.PointLight(0xffe0b0, 0, 40, 1.2); interior.add(intLight);

  // ---------------- under-floor x-ray macro set (S12) ----------------
  const MX = 900, MZ = -900;
  const macro = new THREE.Group(); macro.position.set(MX, 0, MZ); scene.add(macro); macro.visible = false;
  const MY = 4;   // board underside height in the macro set
  kit.box(macro, [40, 14, 1], 0x2b2119, [0, 0, -4]);                       // dark backdrop
  kit.box(macro, [40, 1, 12], 0x3a2c20, [0, 0, 0]);                         // ground under floor
  const joist = kit.box(macro, [1.4, MY - 1.6 - 1, 7.4], 0x6b4529, [0, 1, -0.2]);  // sleeper beam under the boards
  kit.box(macro, [3, 1, 3], 0x8f8a80, [0, 0, 0]);                            // foundation stone
  const mBoards = [];
  for (let k = -2; k <= 2; k++) { const b = new THREE.Group(); b.position.set(k * 3.2, MY, 0); macro.add(b); kit.box(b, [3.05, 0.6, 9], 0xa07448, [0, 0, 0]); mBoards.push(b); }
  const MCZ = 4.0; const clampG = new THREE.Group(); clampG.position.set(0, MY - 1.6, MCZ); macro.add(clampG);
  const clampMat = kit.mat(0x3c4148, { metalness: 0.6, roughness: 0.4, unique: true, emissive: 0xff8a30, emissiveIntensity: 0 });
  kit.box(clampG, [1.8, 0.25, 0.5], 0, [0, 0, 0], { material: clampMat, center: true });
  for (const s of [1, -1]) kit.box(clampG, [0.25, 1.4, 0.5], 0, [s * 0.9, 0.6, 0], { material: clampMat, center: true });
  const nailG = new THREE.Group(); macro.add(nailG);
  const nailMat = kit.mat(0x9aa0a8, { metalness: 0.7, roughness: 0.3, unique: true, emissive: 0xffc040, emissiveIntensity: 0 });
  kit.rod(nailG, [0, 0, 0], [0, -2.6, 0], 0.13, 0, { material: nailMat });
  kit.box(nailG, [0.6, 0.12, 0.6], 0, [0, 0, 0], { material: nailMat, center: true });
  const foot = new THREE.Group(); macro.add(foot);
  kit.box(foot, [2.4, 0.8, 1.2], 0xf1ece0, [0, 0, 0]); kit.box(foot, [0.9, 2.6, 1.0], 0x2a2f45, [-0.6, 0.8, 0]);
  const sparks = []; for (let k = 0; k < 8; k++) { const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), new THREE.MeshBasicMaterial({ color: 0xffe070 })); macro.add(sp); sparks.push(sp); }
  const sRings = []; for (let k = 0; k < 3; k++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 32), new THREE.MeshBasicMaterial({ color: 0xffe36a, transparent: true, depthWrite: false, side: THREE.DoubleSide })); r.position.set(0, MY - 1.4, 4.7); macro.add(r); sRings.push(r); }
  macro.traverse(o => { if (o.isMesh) o.castShadow = false; });

  // ---------------- Gus ----------------
  const GS = 0.5;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  gus.children.forEach(o => {
    if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === 0.04) { o.scale.set(1.5, 2.6, 1.5); o.position.y = 0.39; }
    else o.position.y += 0.26;
  });
  for (const z of [0.15, -0.15]) kit.box(gus, [0.26, 0.05, 0.12], 0xe0705a, [0.12, 0, z]);
  const gusWings = gus.children.filter(o => o.userData.side);
  const foldWings = () => gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
  const GF = new THREE.Vector3(27.2, 0.06, CZ0 + 5.2);      // final spot on the corridor
  const pointer = guards[0];                                // guard at the west end who turns and points

  // ---------------- HUD labels ----------------
  const hud = [];
  const H = (text, a, b, oy = 0.74, size = 1.0, ox = 0, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], size, opts); s.visible = false; hud.push({ s, a, b, ox, oy }); return s; };
  H('UNHEARD?', wCreep, T0(1), 0.74, 1.2, 0, { color: '#ffe36a' });
  H('A GUARD PER DOOR', wGuard, T0(2), 0.76, 0.85);
  H('ZZZ', wSleepy, T0(3), 0.74, 1.2, 0, { color: '#cfe0ff' });
  H('2 RINGS', wTwo, T0(4), 0.74, 1.3);
  H('MOATS 10-20 M', w20 - 0.5, T0(5), 1.05, 1.0);
  H('WALLS 6-10 M', w10b - 0.5, T0(5), 0.72, 1.0);
  H('1603', w1603, T0(6), 0.74, 1.5, 0, { color: '#ffd24a' });
  H('6 HALLS', wSix, T0(7), 0.74, 1.3);
  H('33 ROOMS', w33, T0(8), 1.1, 1.1);
  H('800 TATAMI', w800, T0(8), 0.74, 1.1);
  H('PAINTED SCREENS', wPainted, T0(9), 0.76, 0.9);
  H('SILENT?', wSilent, T0(10), 0.74, 1.2);
  H('ALARM', wAlarm, T0(11), 0.74, 1.4, 0, { color: '#ffd34a' });
  H('NIGHTINGALE FLOOR', wNight - 0.4, T0(12), 0.76, 0.85, 0, { color: '#ffe36a' });
  H('CLAMP', wClamps, T0(13), 1.1, 1.0);
  H('NAIL', wNails, T0(13), 0.74, 1.0);
  H('CHIRP!', wUnheard - 0.8, T0(14), 0.74, 1.3, 0, { color: '#ffe36a' });
  H('1626', w1626, T0(16), 0.74, 1.5, 0, { color: '#ffd24a' });
  H('WORLD HERITAGE', wWorld, T0(17), 0.76, 1.0);
  H('NIJO CASTLE', T0(17) + 0.5, T0(18), 1.05, 1.35);
  H('Kyoto · Japan', T0(17) + 1.0, T0(18), 0.72, 0.75);
  const bGus = kit.bubble(scene, 'I was leaving!', [0, 0, 0], 0.36), bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.3);
  [bGus, bNext].forEach(b => (b.visible = false));

  // ---------------- timeline ----------------
  let curSi = 0;
  const _o = new THREE.Object3D();
  const placeOnCorr = (p, xz, face) => { p.position.set(xz[0], FLT, xz[1]); p.rotation.y = face; };
  on(t => {
    const si = sidx(t); curSi = si;
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    town.visible = si >= 16;

    // walls + moats rise (S3) and stay; hidden before
    const kOut = si < 3 ? 0 : si === 3 ? prog(t, T0(3) + 0.1, 1.4, ease.out) : 1;
    const kIn = si < 3 ? 0 : si === 3 ? prog(t, wTwo - 0.1, 1.2, ease.out) : 1;
    ringOuter.visible = kOut > 0.01; ringOuter.scale.y = Math.max(0.01, kOut);
    ringInner.visible = kIn > 0.01; ringInner.scale.y = Math.max(0.01, kIn);
    const kW = si < 3 ? 0 : si === 3 ? prog(t, wMoats3 - 0.3, 0.9, ease.out) : 1;
    moatWater.forEach(m => { const k = m.parent === ringOuter ? kW : Math.min(kW, kIn); if (m.bank) { m.w.visible = k > 0; } else { m.w.visible = k > 0.01; m.w.position.y = lerp(-1.2, 0.06, k); } });
    bridge.visible = si >= 3;

    // gate (S5 assembles, stays)
    gateG.visible = si >= 5;
    const gk = i => si === 5 ? prog(t, T0(5) + 0.1 + i * 0.35, 0.5, ease.out) : 1;
    gatePosts.forEach((p, i) => (p.scale.y = Math.max(0.01, gk(0))));
    gateTop.position.y = OH + 0.6 + (1 - gk(1)) * 14; gateRoof.position.y = OH + 5.2 + (1 - gk(2)) * 18;
    gateDoors.forEach(d => (d.p.rotation.y = d.s * (si === 5 ? lerp(0, 1.4, prog(t, T0(5) + 1.1, 0.8, ease.inOut)) : 1.4)));
    proc.forEach((q, n) => { q.p.visible = si === 5; if (!q.p.visible) return; const x = 150 - (t - T0(5)) * 6 + q.off; q.p.position.set(x, x < OUT.x1 + 3.6 + OMW + 1 && x > OUT.x1 + 3.6 - 1 ? 0.05 : 0, q.z); q.p.rotation.y = Math.PI; q.p.userData.walk(t, true, 7); });
    oxCart.visible = si === 5; oxCart.position.set(150 - (t - T0(5)) * 6 - 6, 0, GZ); oxCart.rotation.y = Math.PI;

    // halls: hall 0 in S0-S2, none in S3-S5, drop in one by one in S6, then stay
    halls.forEach((h, i) => {
      let vis, dy = 0;
      if (si <= 2) vis = i === 0; else if (si <= 5) vis = false;
      else if (si === 6) { const k = prog(t, wTwist + 0.2 + i * 0.36, 0.45, ease.in); vis = k > 0; dy = (1 - k) * 40; }
      else vis = true;
      h.g.visible = vis; h.g.position.y = dy;
      // cutaway roofs (S7): lift and fade back
      const lift = si === 7 ? Math.min(prog(t, T0(7) + 0.1 + i * 0.12, 0.6, ease.out), 1 - prog(t, T1(7) - 0.5, 0.4)) : 0;
      h.rg.position.y = FL + WALLH + 0.15 + lift * 16; h.rg.visible = lift < 0.98;
      const tk = si === 7 ? prog(t, w800 - 0.6 + i * 0.18, 0.5, ease.back) : 1;
      h.tat.scale.set(Math.max(0.01, tk), Math.max(0.01, tk), 1);
      // makeover (S15): halls widen and roofs bounce, ornaments glint
      const mk = si === 15 ? prog(t, w1626 - 0.4 + i * 0.25, 0.7, ease.back) : 1;
      h.g.scale.set(lerp(0.82, 1, mk), 1, lerp(0.82, 1, mk));
      if (si === 15) h.rg.position.y += Math.sin(clamp((t - w1626 + 0.4 - i * 0.25) / 0.7) * Math.PI) * 2.5;
      const gl = si === 15 ? Math.max(0, Math.sin((t - wShape) * 4 + i)) : 0;
      h.orn.forEach(o => o.scale.setScalar(1 + gl * 0.4));
    });
    goldMat.emissiveIntensity = si === 15 ? 0.2 + 0.6 * Math.max(0, Math.sin((t - T0(15)) * 5)) : 0.2;
    const corrVis = si <= 2 || si >= 6;
    boards.visible = corrVis; corrG.visible = corrVis; posts.visible = corrVis; links.visible = si >= 7 || (si === 6 && t > wDiag);
    lanterns.forEach((l, n) => { l.visible = corrVis; l.rotation.z = (si === 13 ? Math.sin((t - wPurpose) * 5 + n) * 0.35 * prog(t, wPurpose, 0.3) : Math.sin(t * 1.3 + n) * 0.05); l.rotation.x = si === 13 ? Math.cos((t - wPurpose) * 4 + n) * 0.2 : 0; });

    // board glow (S10): a wave runs down the corridor; also pulses under every chirp
    for (let i = 0; i < NB; i++) {
      const x = boardX(i); let g = 0;
      if (si === 10) { const front = lerp(CX0 - 2, CX1 + 2, clamp((t - wFloor + 0.3) / 1.4)); g = Math.max(0, 1 - Math.abs(x - front) / 2.2); if (t > wAlarm) g = Math.max(g, 0.45 + 0.35 * Math.sin((t - wAlarm) * 9)); }
      for (const c of chirps) { const d = t - c.t; if (d >= 0 && d < 0.5 && Math.abs(c.x - x) < 0.4) g = Math.max(g, 1 - d / 0.5); }
      boards.setColorAt(i, _c.copy(BASE_COL).multiplyScalar(0.9 + ((i * 37) % 7) * 0.03).lerp(GLOW_COL, g));
    }
    boards.instanceColor.needsUpdate = true;
    updChirps(si === 12 ? -99 : t);

    // guards: pop in S1, sleepy S2, asleep slumped in S9, wake in S13
    guards.forEach((gd, n) => {
      const ud = gd.userData;
      gd.visible = (si >= 1 && si <= 2) || ((si === 9 || si === 13) && wakeGuards.includes(gd)) || (si === 14 && gd === pointer);
      ud.head.rotation.set(0, 0, 0); ud.body.rotation.set(0, 0, 0); ud.arms.forEach(a => a.rotation.set(0, 0, 0));
      gd.position.set(DOORX[n], FLT, CZ0 + 0.75); gd.rotation.y = -Math.PI / 2;
      if (si === 1) { const k = popK(t, T0(1) + 0.3 + n * 0.28, 0.35); gd.scale.setScalar(Math.max(0.01, k)); }
      else gd.scale.setScalar(1);
      if (si === 2) { const nod = Math.max(0, Math.sin((t - T0(2)) * 2.2 + n * 1.7)); ud.head.rotation.z = -nod * 0.5 * prog(t, wSleepy - 0.3, 0.5); ud.body.rotation.z = -nod * 0.08; if ((n % 3) === 1 && t > wSleepy) { ud.arms[0].rotation.z = Math.PI * 0.85 * Math.max(0, Math.sin((t - wSleepy) * 1.6)); ud.arms[1].rotation.z = ud.arms[0].rotation.z; } }
      if (si === 9) { ud.head.rotation.z = -0.6; ud.body.rotation.z = -0.15; gd.position.y = FLT - 0.35; }
      if (si === 13) {
        const wk = prog(t, wPurpose - 0.2, 0.4, ease.back), turn = prog(t, wPurpose + 0.2, 0.5, ease.out);
        ud.head.rotation.z = lerp(-0.6, 0.15, wk);
        const toward = n === 1 ? 0 : Math.PI; gd.rotation.y = lerp(-Math.PI / 2, toward, turn);
        const walkK = clamp((t - wPurpose - 0.6) / 2.5); gd.position.x = DOORX[n] + (n === 1 ? 1 : -1) * walkK * 3.5; gd.position.z = CZ0 + 0.75 + turn * 0.6;
        ud.walk(t, walkK > 0 && walkK < 1, 7);
      }
      if (si === 14) {
        const turn = prog(t, wAnyway - 0.5, 0.4, ease.out);
        gd.position.set(DOORX[0], FLT, CZ0 + 1.0); gd.rotation.y = lerp(-Math.PI / 2, 0, turn);
        ud.arms[0].rotation.z = turn * Math.PI * 0.5; ud.head.rotation.z = turn * 0.1;
      }
    });

    // intruder (S0 creep with chirps, S9 silent, S13 freezes)
    intruder.visible = si === 0 || si === 9 || si === 13;
    const ui = intruder.userData; ui.body.rotation.set(0, 0, 0); ui.arms.forEach(a => a.rotation.set(0, 0, 0));
    if (si === 0) { placeOnCorr(intruder, pIntr0(t), Math.PI); ui.walk(t, true, 7.5); ui.body.rotation.z = 0.25; ui.arms.forEach((a, i) => (a.rotation.z += 0.5)); }
    if (si === 9) { placeOnCorr(intruder, pIntr9(t), Math.PI); ui.walk(t, true, 6); ui.body.rotation.z = 0.3; ui.arms.forEach(a => (a.rotation.z += 0.6)); }
    if (si === 13) { placeOnCorr(intruder, pIntr13(t), Math.PI); const moving = kFreeze(t) < 1; ui.walk(t, moving, 7); ui.body.rotation.z = moving ? 0.25 : 0; if (!moving) { ui.legs[0].rotation.z = 0.5; ui.legs[1].rotation.z = -0.3; ui.arms.forEach((a, i) => (a.rotation.z = Math.PI * 0.9)); ui.body.position.y = Math.sin(t * 30) * 0.02; } }

    // walker (S10-S11), tourists (S16)
    walker.visible = si === 10 || si === 11;
    if (walker.visible) { placeOnCorr(walker, pWalk(t), 0); walker.userData.walk(t, t > T0(10) + 0.6, 7.8); }
    tourists.forEach((p, n) => { p.visible = si >= 16; if (!p.visible) return; const x = lerp(16, 44, ((t - T0(16)) * 0.08 + n / 8) % 1); p.position.set(x, FLT, CZ + (n % 2 ? 0.5 : -0.4)); p.position.y = FLT + Math.abs(Math.sin(t * 7 + n)) * 0.05; });

    // interior (S8): screens slide open row by row
    interior.visible = si === 8; intLight.intensity = si === 8 ? 1.5 : 0; intLight.position.set(lerp(RL * NR / 2 - 2, -RL, clamp((t - T0(8)) / 4.3)), 2.8, 0);
    screenRows.forEach(({ row, r }) => { const k = prog(t, wPainted - 0.5 + (r - 1) * 0.6, 0.55, ease.inOut); row.forEach(q => { q.p.position.z = q.z0 + q.dir * k * (q.k === 0 || q.k === 3 ? 0.4 : 2.2); }); });

    // macro (S12): boards flex under the foot, nail slides against the clamp
    macro.visible = si === 12;
    if (macro.visible) {
      const cyc = t > wFlex - 0.4 ? ((t - wFlex + 0.4) % 1.1) / 1.1 : (t - T0(12)) / 1.6 < 1 ? -1 : -1;
      const press = cyc < 0 ? prog(t, T0(12) + 0.6, 0.5) * 0.15 : Math.sin(cyc * Math.PI) ;
      const dip = press * 0.45;
      mBoards.forEach((b, k) => { const w = Math.max(0, 1 - Math.abs(k * 3.2 - 0.6) / 4.5); b.position.y = MY - dip * w; b.rotation.z = (k - 0.2) * dip * 0.04; });
      nailG.position.set(0.0, MY - 0.3 - dip, MCZ);
      foot.position.set(0.6 + Math.sin(t * 2) * 0.05, MY + 0.3 - dip + (1 - clamp(press * 3)) * 0.8, 3.6);
      const rub = cyc >= 0 ? Math.abs(Math.cos(cyc * Math.PI)) < 0.6 ? 1 : 0 : 0;
      clampMat.emissiveIntensity = (t > wClamps - 0.1 && t < wClamps + 0.8 ? 0.7 : 0) + rub * 0.5; nailMat.emissiveIntensity = (t > wNails - 0.1 && t < wNails + 0.8 ? 0.8 : 0) + rub * 0.5;
      sparks.forEach((sp, k) => { const a = k / 8 * Math.PI * 2 + t * 3, d = ((t * 2.2 + k * 0.13) % 1); sp.visible = cyc >= 0 && press > 0.4; sp.position.set(Math.cos(a) * d * 1.3, MY - 1.6 + Math.sin(a) * d * 1.3, MCZ + 0.6); sp.scale.setScalar(1 - d); });
      sRings.forEach((r, k) => { const d = ((t - T0(12)) * 1.4 + k / 3) % 1; r.visible = t > wFlex - 0.4; r.scale.setScalar(1 + d * 4); r.material.opacity = 1 - d; });
    }

    // Gus: backwards walk (S14), final spot (S18)
    gus.visible = si === 14 || si === 18;
    gus.scale.setScalar(GS); gus.rotation.set(0, 0, 0); gusWings.forEach(w => w.scale.set(1, 1, 1));
    if (si === 14) {
      const p = pGus(t), moving = t < T1(14) - 0.25;
      const hop = moving ? Math.abs(Math.sin((t - T0(14) - 0.3) / 0.34 * Math.PI)) * 0.08 : 0;
      gus.position.set(p[0], FLT + hop, p[1]); foldWings();
      gus.rotation.y = 0.15 + Math.sin(t * 9) * 0.05;   // faces +x (away from where he's going), slight side view
      if (t > wAnyway - 0.2) { const k = prog(t, wAnyway - 0.2, 0.25, ease.back); gus.rotation.z = -0.15 * k; gusWings.forEach(w => (w.rotation.x = (0.75 + 0.5 * k) * w.userData.side)); }
    } else if (si === 18) {
      const k = prog(t, T0(18) - 0.05, 0.5, ease.out);
      gus.position.set(GF.x - (1 - k) * 2.5, GF.y + Math.sin(k * Math.PI) * 0.6 + (k >= 0.97 ? Math.abs(Math.sin(t * 3.2)) * 0.02 : 0), GF.z);
      const aCam = lerp(1.15, -0.4, clamp((t - T0(18)) / 6)); gus.rotation.set(0, aCam - Math.PI / 2 - 0.6 + Math.sin(t * 2.0) * 0.06, 0);   // three-quarter toward the camera, beak to screen-left
      gus.userData.flap(t, k < 0.97); if (k >= 0.97) foldWings();
    }
  });

  // ---------------- camera ----------------
  const _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
    kit.popScale(bGus, curSi === 14 && t > wLeaving - 0.2 ? popK(t, wLeaving - 0.2, 0.3) : 0);
    bGus.position.copy(gus.position).addScaledVector(_u, 1.25).addScaledVector(_r, 0.2);
    kit.popScale(bNext, curSi === 18 && t > T0(18) + 0.5 ? popK(t, T0(18) + 0.5, 0.3) : 0);
    if (curSi === 18) {
      bNext.position.copy(gus.position).addScaledVector(_r, 0.7).addScaledVector(_u, 0.5);
      if (DEBUG_GUS) {
        const bc = new THREE.Vector3(0, 0.86, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const hd = new THREE.Vector3(0.68, 1.73, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const ft = new THREE.Vector3(0.05, 0, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const bb = new THREE.Box3().setFromObject(gus), xs = []; for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) xs.push(new THREE.Vector3(x, y, z).project(cam).x);
        console.error(`[gus] t=${t.toFixed(2)} width=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTopY=${((1 - hd.y) / 2 * 100).toFixed(1)}% feetY=${((1 - ft.y) / 2 * 100).toFixed(1)}%`);
      }
    }
  });
  // S0 hook: fast low run down the corridor behind the creeping intruder, posts whipping past
  dir.follow(0, (t, u) => { const x = lerp(49, 33, u); const yaw = Math.sin(t * 2.6) * 0.18; return { pos: [x, FLT + 0.75 + Math.sin(t * 4.1) * 0.08, CZ + 0.82], look: [x - 6, FLT + 0.75, CZ + 0.82 - 6 * Math.tan(0.14 + yaw)] }; });
  // S1-S2: track along the corridor from the garden side as guards pop in, then rise to show the long line
  dir.follow(T0(1), (t, u) => { const k = clamp((t - T0(1)) / (T0(3) - T0(1))); const x = lerp(14, 40, k); return { pos: [x, FLT + lerp(1.6, 4.5, k), CZ + lerp(4.2, 8.5, k)], look: [x + 5, FLT + 1.2, CZ0] }; });
  // S3: high orbit over the compound as both rings rise
  dir.follow(T0(3), (t, u) => { const a = lerp(1.45, 0.2, u), R = lerp(64, 50, u), c = [OUT.x1 - 10, 0, OUT.z1 - 10]; return { pos: [c[0] + Math.sin(a) * R, lerp(42, 30, u), c[2] + Math.cos(a) * R], look: [c[0] - 40, 0, c[2] - 30] }; });
  // S4: low skim over the south moat along the stone wall
  dir.follow(T0(4), (t, u) => { const x = lerp(70, 30, u); return { pos: [x, lerp(1.6, 4.5, u), OUT.z1 + 3.6 + OMW * 0.55], look: [x - 12, lerp(5, 7, u), OUT.z1 + 1] }; });
  // S5: in front of the east gate as it assembles, procession walking in
  dir.follow(T0(5), (t, u) => ({ pos: seg([142, 3.5, GZ + 16], [126, 5, GZ + 9], u), look: seg([OUT.x1, 7, GZ], [OUT.x1, 8, GZ], u) }));
  // S6: near top-down, halls dropping in along the diagonal
  dir.follow(T0(6), (t, u) => { const a = lerp(-0.7, 0.5, u); return { pos: [-6 + Math.sin(a) * 34, lerp(82, 66, u), -8 + Math.cos(a) * 34], look: [-6, 0, -8] }; });
  // S7: cutaway glide over the open halls
  dir.follow(T0(7), (t, u) => ({ pos: seg([62, 42, 52], [24, 46, 44], u), look: seg([8, 0, 2], [-12, 0, -12], u) }));
  // S8: interior dolly through the opening screens
  dir.follow(T0(8), (t, u) => ({ pos: [IX + lerp(RL * NR / 2 - 1.5, RL * NR / 2 - 13, u), 1.5, IZ + Math.sin(u * 3) * 0.6], look: [IX + lerp(RL * NR / 2 - 9, -RL * NR / 2, u), 1.6, IZ] }));
  // S9: low behind the silent intruder
  dir.follow(T0(9), (t, u) => { const p = pIntr9(t); return { pos: [p[0] + lerp(4.5, 3.6, u), FLT + 0.6, CZ + 0.9], look: [p[0] - 3, FLT + 1.1, CZ - 0.6] }; });
  // S10-S11: above the boards, glow wave, then follow the chirping walker
  dir.follow(T0(10), (t, u) => { const k = ease.inOut(clamp((t - T0(10)) / (T0(11) + 0.6 - T0(10)))); const p = pWalk(t); return { pos: [p[0] - lerp(3.2, 2.6, k), FLT + lerp(3.0, 1.55, k), CZ + lerp(0.9, 0.55, k)], look: [p[0] + lerp(7, 2.2, k), FLT + lerp(0.1, 0.7, k), CZ - 0.2] }; });
  // S12: under-floor macro, side view
  dir.follow(T0(12), (t, u) => ({ pos: [MX + lerp(-2.6, 2.4, u), MY + lerp(-0.2, 0.4, u), MZ + lerp(10.2, 8.8, u)], look: [MX + 0.2, MY - 0.7, MZ + MCZ] }));
  // S13: from the garden, intruder freezes, guards wake and turn
  dir.follow(T0(13), (t, u) => ({ pos: seg([38, FLT + 3.2, CZ + 9.5], [32.5, FLT + 1.4, CZ + 4.4], u), look: seg([31.5, FLT + 1.0, CZ0], [31.5, FLT + 1.1, CZ0], u) }));
  // S14: alongside Gus walking backwards
  dir.follow(T0(14), (t, u) => { const p = pGus(t); return { pos: [p[0] + lerp(2.6, 2.0, u), FLT + 0.85, CZ + 0.55], look: [p[0] - 2.5, FLT + 0.55, CZ - 0.15] }; });
  // S15: orbit over the palace makeover
  dir.follow(T0(15), (t, u) => { const a = lerp(1.0, 0.45, u), R = lerp(95, 80, u), c = [-6, 0, -8]; return { pos: [c[0] + Math.sin(a) * R, lerp(48, 40, u), c[2] + Math.cos(a) * R], look: [c[0], 4, c[2]] }; });
  // S16: rising over the compound and the modern city
  dir.follow(T0(16), (t, u) => ({ pos: seg([70, 8, 70], [150, 110, 190], u), look: seg([20, 4, 20], [-20, 0, -10], u) }));
  // S17: golden hero arc from the south-east
  dir.follow(T0(17), (t, u) => { const a = lerp(-0.05, -1.1, u), R = lerp(60, 50, u), c = [-6, 0, -8]; return { pos: [c[0] + Math.sin(a) * R, lerp(9, 15, u), c[2] + Math.cos(a) * R], look: [c[0], 6, c[2]] }; });
  // S18: Gus on the corridor, camera gliding in alongside
  const gc = new THREE.Vector3(GF.x, GF.y + 0.86 * GS, GF.z);
  dir.follow(T0(18), (t, u) => {
    const a = lerp(1.15, -0.4, u), d = lerp(3.8, 3.55, u);
    const pos = [gc.x + Math.sin(a) * d, gc.y + 0.15, gc.z + Math.cos(a) * d];
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.1, -0.57) };
  });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [wCreep, wUnheard0, wGuard, wSleepy, wArmy, wTwo, w20, w10b, w1603, wSix, w33, w800, wPainted, wSilent, wAlarm, wChirp, wNight, wClamps, wSqueak, wUnheard, wAnyway, w1626, wWorld, T0(17) + 0.5];
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.a, type: 'pop' }));
  chirps.forEach(c => sfx.push({ t: c.t, type: 'pop' }));
  halls.forEach((h, i) => sfx.push({ t: wTwist + 0.2 + i * 0.36 + 0.45, type: 'thud' }));
  sfx.push({ t: T0(3) + 1.2, type: 'thud' }, { t: T0(5) + 1.0, type: 'thud' }, { t: wAlarm, type: 'ding' }, { t: wLeaving - 0.2, type: 'pop' }, { t: T0(18) + 0.5, type: 'pop' }, { t: w1603, type: 'ding' }, { t: T0(17) + 0.5, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
