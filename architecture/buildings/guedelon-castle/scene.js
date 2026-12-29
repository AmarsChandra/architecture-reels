// Guédelon Castle — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): east = +x, south = +z. The castle (40 m square) sits at the origin in a forest clearing.
// Great tower at the north-west corner, gatehouse in the middle of the south wall. Around it: the old
// sandstone quarry (east), the pond (south-west), lime kiln + mortar pit (north), wood yard (west),
// the treadwheel crane against the great tower (west), workshops + visitors' path (south).
// Detached set far away at x≈900: the naive "ready-cut stone from far away" road with ox carts (S1, S2).
import { withFollow, hudPlace, aimAt, along, polyLen, frustumGeo, soldier, stoneTexture, grassTexture, waterTexture, rockTexture, instBoxes } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const DEBUG_GUS = false;
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  Object.assign(sun.shadow.camera, { left: -120, right: 120, top: 120, bottom: -120 }); sun.shadow.camera.updateProjectionMatrix();
  const S = timing.sentences;
  const T0 = i => S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4, nth = 0) => { const ws = W.filter(x => x.s >= T0(i) - 0.05 && x.s < (S[i + 1] ? S[i + 1].t0 : END) && re.test(x.w)); return ws[nth] ? ws[nth].s : T0(i) + d; };
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const sidx = t => { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 1e-6) k = i; return k; };
  const seg = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const LAST = S.length - 1;           // "Follow..."
  const TITLE = S.length - 2;          // "And that, my friend..."

  // ---------------- key word times ----------------
  const wPower = wAt(/power/i, 0, 2.0), wTrucks = wAt(/trucks/i, 0, 3.0), wCranes = wAt(/cranes/i, 0, 4.0);
  const wFar = wAt(/far/i, 1, 2.8);
  const wCart = wAt(/cart/i, 2, 3.0), wDays = wAt(/days/i, 2, 3.8);
  const wQuarry = wAt(/quarry/i, 3, 1.6), wForest = wAt(/forest/i, 3, 2.8), wPond = wAt(/pond/i, 3, 3.8);
  const wSplit = wAt(/split/i, 4, 0.8), wHand = wAt(/hand/i, 4, 1.8), wChisel = wAt(/chisel/i, 4, 3.4);
  const wGlue = wAt(/glue/i, 5, 1.2), wKiln = wAt(/kiln/i, 5, 2.6), wMortar = wAt(/mortar/i, 5, 3.6);
  const wOak = wAt(/oak/i, 6, 1.0), wScaf = wAt(/scaffold/i, 6, 2.0), wAxes = wAt(/axes/i, 6, 3.0), wSaws = wAt(/saws/i, 6, 3.8);
  const wTwist = wAt(/twist/i, 7, 0.5), wMotor = wAt(/motor/i, 7, 1.8), wWalk = wAt(/walk/i, 7, 2.6), wWheel = wAt(/wheel/i, 7, 3.6);
  const wRope = wAt(/rope/i, 8, 0.8), wAxle = wAt(/axle/i, 8, 1.6), wKilos = wAt(/four|450/i, 8, 2.6);
  const wFun = wAt(/fun/i, 9, 0.5), w1228 = wAt(/twelve|1228/i, 9, 2.4), wPlan = wAt(/plan/i, 9, 4.4);
  const wWalls = wAt(/walls/i, 10, 0.6), wRound = wAt(/round/i, 10, 1.4), wGateh = wAt(/gatehouse/i, 10, 2.8), wGreat = wAt(/great/i, 10, 3.6);
  const w40 = wAt(/forty|40/i, 11, 0.4), wSmith = wAt(/blacksmith/i, 11, 2.2), wRopeM = wAt(/rope/i, 11, 3.0);
  const w1997 = wAt(/nineteen|1997/i, 12, 1.6), w25 = wAt(/twenty|25/i, 12, 3.4);
  const wSpeed = wAt(/speed/i, 13, 0.5), wSlip = wAt(/slipped/i, 13, 2.0), w2030 = wAt(/twenty|2030/i, 13, 3.0);
  const wCal = wAt(/calendar/i, 14, 1.8), wParty = wAt(/party/i, 14, 3.0), wTaping = wAt(/taping/i, 14, 4.0);
  const wVisit = wAt(/visitors/i, 15, 1.0), wRise = wAt(/rise/i, 15, 3.6);

  // ---------------- materials ----------------
  const stoneBase = stoneTexture();
  const texCache = new Map();
  const stoneMat = (rx, ry, tint = 0xf2d2a6) => {
    const key = `${Math.max(1, Math.round(rx))}x${Math.max(1, Math.round(ry))}:${tint}`;
    if (!texCache.has(key)) { const t = stoneBase.clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, Math.round(rx)), Math.max(1, Math.round(ry))); texCache.set(key, new THREE.MeshStandardMaterial({ map: t, color: tint, roughness: 0.92 })); }
    return texCache.get(key);
  };
  const plainStone = kit.mat(0xd4ad7e, { roughness: 0.95 });
  const freshStone = kit.mat(0xe9c48f, { roughness: 0.9 });
  const rockBase = rockTexture();
  const rockMat = (rx, ry) => { const t = rockBase.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, color: 0xf0c890, roughness: 1 }); };
  const dark = kit.mat(0x221d1a, { roughness: 0.6 });
  const roofMat = kit.mat(0x9a4a32, { roughness: 0.8, flatShading: true });
  const wood = kit.mat(0x7a5634), woodDark = kit.mat(0x5a3d26), woodLight = kit.mat(0xa77d4f);
  const grassTex = grassTexture(); grassTex.repeat.set(1 / 7, 1 / 7);
  const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, color: 0xffffff, roughness: 1 });
  const dirtMat = kit.mat(0xb89a6c, { roughness: 1 });
  const pondTex = waterTexture(); pondTex.repeat.set(3, 3);
  const pondMat = new THREE.MeshStandardMaterial({ map: pondTex, color: 0xd8eef5, roughness: 0.2, metalness: 0.15 });

  // ---------------- ground ----------------
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), grassMat); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g); }
  { const d = new THREE.Mesh(new THREE.CircleGeometry(46, 40), dirtMat); d.rotation.x = -Math.PI / 2; d.position.y = 0.03; d.receiveShadow = true; scene.add(d); }
  // dirt tracks: quarry → site, visitors' path along the south
  const track = (x0, z0, x1, z1, w) => { const L = Math.hypot(x1 - x0, z1 - z0); const m = new THREE.Mesh(new THREE.PlaneGeometry(L, w), dirtMat); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(z1 - z0, x1 - x0); m.position.set((x0 + x1) / 2, 0.04, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m); };
  track(20, -5, 56, -8, 5); track(-80, 33, 80, 33, 3.4); track(-46, -20, -24, -16, 4); track(0, -20, 8, -48, 4);

  // ---------------- forest (instanced oaks) ----------------
  const forestG = new THREE.Group(); scene.add(forestG);
  const HOOK = z => [Math.sin(z * 0.035) * 6 - 6, z];           // hook path x for a given z (z from 210 down to 80)
  {
    const N = 6500, rT = rng(9);
    const trunkM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.42, 1, 6), kit.mat(0x5b4330, { unique: true }), N);
    const crownM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0xffffff, { unique: true, flatShading: true }), N);
    const d = new THREE.Object3D(), col = new THREE.Color(); let n = 0;
    const greens = [0x4f7d3a, 0x5f8f42, 0x41703a, 0x6f9a48, 0x557f36];
    let guard = 0;
    while (n < N && guard++ < 60000) {
      const x = (rT() - 0.5) * 560, z = (rT() - 0.5) * 560;
      const r = Math.hypot(x * 0.95, z);
      if (r < 78 || r > 290) continue;
      if (Math.hypot(x + 60, z - 50) < 22) continue;                  // pond
      if (x > 45 && x < 95 && z > -40 && z < 20) continue;            // quarry
      if (z > 70 && z < 230) { const hx = HOOK(z)[0]; if (Math.abs(x - hx) < 2.9) continue; }
      if (x > -30 && x < 50 && z > 50 && z < 78) continue;            // visitors' meadow + Gus spot
      const h = 4 + rT() * 3.5, s = 2.4 + rT() * 2.4;
      d.position.set(x, h / 2, z); d.rotation.set(0, rT() * 6, 0); d.scale.set(1 + rT() * 0.4, h, 1 + rT() * 0.4); d.updateMatrix(); trunkM.setMatrixAt(n, d.matrix);
      d.position.set(x, h + s * 0.7, z); d.scale.set(s, s * 0.85, s); d.rotation.set(rT(), rT() * 6, 0); d.updateMatrix(); crownM.setMatrixAt(n, d.matrix);
      crownM.setColorAt(n, col.set(greens[n % greens.length])); n++;
    }
    trunkM.count = crownM.count = n; trunkM.castShadow = crownM.castShadow = true; crownM.receiveShadow = true;
    if (crownM.instanceColor) crownM.instanceColor.needsUpdate = true;
    forestG.add(trunkM, crownM);
    // undergrowth bushes along the hook corridor (close detail)
    const bl = [], rb = rng(19);
    for (let k = 0; k < 1500; k++) { const z = 80 + rb() * 150, hx = HOOK(z)[0], side = rb() < 0.5 ? -1 : 1, x = hx + side * (1.6 + rb() * 5); const s = 0.6 + rb() * 1.1; bl.push({ p: [x, s * 0.4, z], s: [s * 1.4, s, s * 1.3], ry: rb() * 6, c: greens[k % 5] }); }
    instBoxes(forestG, kit.mat(0xffffff, { unique: true, flatShading: true }), bl, false);
  }

  // ---------------- the castle ----------------
  const castle = new THREE.Group(); scene.add(castle);
  const HC = 20, WT = 10, TH = 2.6, GT_X = -HC, GT_Z = -HC, GT_R = 7, GT_TOP = 24;
  const wallsG = new THREE.Group(); castle.add(wallsG);
  const wallBox = (parent, w, h, d, x, y, z, tint) => kit.box(parent, [w, h, d], 0, [x, y, z], { material: stoneMat(Math.max(w, d) / 4, h / 4, tint) });
  wallBox(wallsG, 2 * HC, WT, TH, 0, 0, -HC);
  wallBox(wallsG, TH, WT, 2 * HC, HC, 0, 0);
  wallBox(wallsG, TH, WT, 2 * HC, -HC, 0, 0);
  wallBox(wallsG, HC - 3, WT, TH, -(HC + 3) / 2, 0, HC);
  wallBox(wallsG, HC - 3, WT, TH, (HC + 3) / 2, 0, HC);
  {
    const ml = [];
    for (let k = -HC + 1.5; k <= HC - 1.5; k += 2.1) {
      ml.push({ p: [k, WT + 0.55, -HC - TH / 2 + 0.4], s: [1.2, 1.1, 0.8] }, { p: [HC + TH / 2 - 0.4, WT + 0.55, k], s: [0.8, 1.1, 1.2] }, { p: [-HC - TH / 2 + 0.4, WT + 0.55, k], s: [0.8, 1.1, 1.2] });
      if (Math.abs(k) > 4) ml.push({ p: [k, WT + 0.55, HC + TH / 2 - 0.4], s: [1.2, 1.1, 0.8] });
    }
    instBoxes(wallsG, plainStone, ml);
    const wl = []; for (const s of [-1, 1]) for (let k = -13; k <= 13; k += 6.5) { if (Math.abs(k) < 4) continue; wl.push({ p: [k, 6, s * (HC + TH / 2 + 0.03)], s: [0.3, 1.6, 0.1] }); wl.push({ p: [s * (HC + TH / 2 + 0.03), 6, k], s: [0.1, 1.6, 0.3] }); }
    instBoxes(wallsG, dark, wl, false);
  }
  // great hall range inside the north wall, with a tiled roof
  const hallG = new THREE.Group(); hallG.position.set(2, 0, -HC + TH / 2 + 4); castle.add(hallG);
  wallBox(hallG, 26, 9, 8, 0, 0, 0, 0xf4dcb8);
  { const rf = new THREE.Mesh(frustumGeo(13.3, 4.4, 13.3, 0.05, 4.2), roofMat); rf.position.y = 9; rf.castShadow = true; hallG.add(rf);
    for (let k = -10; k <= 10; k += 4) kit.box(hallG, [1.2, 2.2, 0.1], 0, [k, 4.6, 4.04], { material: dark }); kit.box(hallG, [1.6, 2.6, 0.12], 0x6b4a30, [-12, 0, 4.05]); }
  // round towers
  const roundTower = (parent, x, z, r, top, tint) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.4, top, 20), stoneMat(2 * Math.PI * r / 4, top / 4, tint)); c.position.y = top / 2; c.castShadow = c.receiveShadow = true; g.add(c);
    const ml = []; const n = Math.round(r * 3); for (let k = 0; k < n; k++) { const a = k / n * 6.283; ml.push({ p: [Math.cos(a) * (r - 0.35), top + 0.55, Math.sin(a) * (r - 0.35)], s: [1.1, 1.1, 0.7], ry: -a + Math.PI / 2 }); }
    instBoxes(g, plainStone, ml);
    for (let k = 0; k < 3; k++) { const a = Math.atan2(z, x) + (k - 1) * 0.7; kit.box(g, [0.1, 1.6, 0.3], 0, [Math.cos(a) * (r + 0.05), top * 0.45, Math.sin(a) * (r + 0.05)], { material: dark }).rotation.y = -a; }
    return g;
  };
  const corners = [[HC, -HC], [HC, HC], [-HC, HC]].map(([x, z]) => roundTower(castle, x, z, 4.3, 15));
  // conical slate roof on the finished SE tower (shows a "finished" piece)
  { const cone = new THREE.Mesh(new THREE.ConeGeometry(4.9, 6, 20), kit.mat(0x4a5464, { flatShading: true })); cone.position.y = 15 + 3 + 0.3; cone.castShadow = true; corners[1].add(cone); }
  // gatehouse: twin round towers + passage block on the south wall
  const gateG = new THREE.Group(); castle.add(gateG);
  for (const s of [-1, 1]) roundTower(gateG, s * 5, HC + 1.2, 3.3, 14);
  wallBox(gateG, 6, 13, 5, 0, 0, HC + 0.6);
  kit.box(gateG, [3.0, 4.6, 0.2], 0, [0, 0, HC + 3.2], { material: dark });
  { const arch = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.2, 14, 1, false, 0, Math.PI), dark); arch.rotation.set(Math.PI / 2, 0, Math.PI / 2); arch.position.set(0, 4.6, HC + 3.2); gateG.add(arch); }
  { const ml = []; for (let k = -2.4; k <= 2.5; k += 1.6) ml.push({ p: [k, 13.5, HC + 3.0], s: [1.0, 1.0, 0.7] }); instBoxes(gateG, plainStone, ml); }
  // great tower (north-west), still under construction: scaffolding ring + putlog platforms on top
  const greatG = new THREE.Group(); castle.add(greatG);
  roundTower(greatG, GT_X, GT_Z, GT_R, GT_TOP, 0xe9c79c);
  const scaffG = new THREE.Group(); castle.add(scaffG);
  {
    const sl = [];
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, r = GT_R + 1.1; sl.push({ p: [GT_X + Math.cos(a) * r, GT_TOP + 0.5, GT_Z + Math.sin(a) * r], s: [0.18, 7, 0.18] }); }
    for (const y of [GT_TOP - 1.5, GT_TOP + 1.5, GT_TOP + 3.6]) for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * 6.283, r = GT_R + 1.1; sl.push({ p: [GT_X + Math.cos(a) * r, y, GT_Z + Math.sin(a) * r], s: [0.14, 0.14, 2.9], ry: -a }); }
    for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * 6.283, r = GT_R + 0.6; sl.push({ p: [GT_X + Math.cos(a) * r, GT_TOP - 1.4, GT_Z + Math.sin(a) * r], s: [1.4, 0.12, 2.6], ry: -a, c: 0xa77d4f }); }
    // scaffold on the east wall (putlog holes + poles)
    for (let z = -16; z <= 16; z += 3.2) { sl.push({ p: [HC + TH / 2 + 1.2, 6, z], s: [0.16, 12, 0.16] }); }
    for (const y of [3, 6.5, 10]) sl.push({ p: [HC + TH / 2 + 1.2, y, 0], s: [0.14, 0.14, 33] }, { p: [HC + TH / 2 + 0.7, y - 0.1, 0], s: [1.1, 0.1, 33], c: 0xa77d4f });
    instBoxes(scaffG, kit.mat(0x8a6440, { unique: true }), sl);
    // half-built course of fresh blocks on the great tower top
    const fl = []; for (let k = 0; k < 22; k++) { const a = k / 22 * 6.283; if (k % 4 === 3) continue; fl.push({ p: [GT_X + Math.cos(a) * (GT_R - 0.7), GT_TOP + 0.35, GT_Z + Math.sin(a) * (GT_R - 0.7)], s: [1.5, 0.7, 1.0], ry: -a + Math.PI / 2 }); }
    instBoxes(scaffG, freshStone, fl);
  }
  const castleMeshes = []; castle.traverse(o => o.isMesh && castleMeshes.push(o));
  // plan outline (S9): glowing lines drawn on the ground
  const planMat = kit.mat(0xffd24a, { unique: true, emissive: 0xffb020, emissiveIntensity: 0.9 });
  const planLines = [[[-HC, -HC], [HC, -HC]], [[HC, -HC], [HC, HC]], [[HC, HC], [-HC, HC]], [[-HC, HC], [-HC, -HC]]].map(([a, b]) => {
    const g = new THREE.Group(); g.position.set(a[0], 0.12, a[1]); g.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); scene.add(g);
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.3, 2.6), planMat); m.geometry.translate(0.5, 0, 0); m.scale.x = Math.hypot(b[0] - a[0], b[1] - a[1]); g.add(m); g.userData.len = m.scale.x; g.userData.m = m; return g;
  });
  const planCircles = [[HC, -HC, 4.3], [HC, HC, 4.3], [-HC, HC, 4.3], [GT_X, GT_Z, GT_R], [-5, HC + 1.2, 3.3], [5, HC + 1.2, 3.3]].map(([x, z, r]) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.8, 6, 32), planMat); m.rotation.x = Math.PI / 2; m.position.set(x, 0.15, z); scene.add(m); return m; });

  // ---------------- people ----------------
  const TUNIC = [0x8a5a3a, 0x4a6a8a, 0xa8443a, 0x6c7a44, 0xc9a25a, 0x5a4a6a, 0x9a7a5a];
  const worker = (p, n, tool = null, opts = {}) => {
    const w = soldier(kit, scene, p, TUNIC[n % TUNIC.length], n * 0.9, { hat: false, pants: 0x4a3a2a, ...opts });
    const ud = w.userData;
    // linen coif on some heads
    if (n % 2 === 0) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 6, 0, 6.283, 0, 1.6), kit.mat(0xeee6d4)); c.position.y = 1.54; ud.body.add(c); }
    if (tool) {
      const tg = new THREE.Group(); tg.position.y = -0.55; ud.arms[0].add(tg);
      if (tool === 'pick' || tool === 'axe' || tool === 'hammer' || tool === 'hoe') {
        kit.box(tg, [0.06, tool === 'hoe' ? 1.8 : tool === 'hammer' ? 0.5 : 0.95, 0.06], 0, [0, tool === 'hoe' ? -1.2 : tool === 'hammer' ? -0.3 : -0.7, 0], { material: wood });
        const hl = tool === 'hoe' ? -1.15 : tool === 'hammer' ? -0.3 : -0.68;
        if (tool === 'pick') kit.box(tg, [0.7, 0.08, 0.08], 0x8a8f96, [0.1, hl, 0], { center: true });
        if (tool === 'axe') kit.box(tg, [0.3, 0.22, 0.05], 0x9aa0a6, [0.14, hl + 0.06, 0], { center: true });
        if (tool === 'hammer') kit.box(tg, [0.22, 0.12, 0.12], 0x6a6f76, [0, hl + 0.06, 0], { center: true });
        if (tool === 'hoe') kit.box(tg, [0.36, 0.05, 0.3], 0x8a8f96, [0.12, hl - 0.65, 0], { center: true });
      }
      ud.tool = tg;
    }
    return w;
  };
  const resetPose = ud => { ud.arms.forEach(a => a.rotation.set(0, 0, 0)); ud.legs.forEach(l => l.rotation.set(0, 0, 0)); ud.body.rotation.set(0, 0, 0); ud.body.position.y = 0; };
  const swing = (ud, t, sp, ph, lo, hi, two = false) => { const k = 0.5 + 0.5 * Math.sin(t * sp + ph); const v = lerp(lo, hi, Math.pow(k, 2.2)); ud.arms[0].rotation.z = v; if (two) ud.arms[1].rotation.z = v; ud.body.rotation.z = -0.15 * (1 - k); };

  // ---------------- quarry (east) ----------------
  const quarryG = new THREE.Group(); scene.add(quarryG);
  {
    // three stepped benches of sandstone, faces looking west (-x)
    const benches = [[52, 0, 3.2], [58, 3.2, 3.0], [64, 6.2, 3.0]];
    benches.forEach(([x0, y0, h]) => { const w = 92 - x0; const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 46), stoneMat(w / 4, h / 4, 0xf7dfba)); m.position.set(x0 + w / 2, y0 + h / 2, -10); m.castShadow = m.receiveShadow = true; quarryG.add(m); });
    // grass cap on top
    { const m = new THREE.Mesh(new THREE.BoxGeometry(22, 0.4, 46), grassMat); m.position.set(81, 9.4, -10); quarryG.add(m); }
    // loose cut blocks on the benches and the floor
    const bl = [], rq = rng(51);
    for (let k = 0; k < 46; k++) { const bi = k % 3, x = [49 + rq() * 3, 55 + rq() * 2.5, 61 + rq() * 2.5][bi] - (bi === 0 ? rq() * 12 : 0), y = [0, 3.2, 6.2][bi], z = -30 + rq() * 40; const s = 0.6 + rq() * 0.5; bl.push({ p: [x, y + s * 0.35, z], s: [s * 1.6, s * 0.7, s], ry: rq() * 0.6, c: [0xe9c48f, 0xdcb27c, 0xf0d0a0][k % 3] }); }
    instBoxes(quarryG, kit.mat(0xffffff, { unique: true }), bl);
    // shear legs (wooden tripod) at the quarry edge
    for (const a of [0, 2.1, 4.2]) { const r = kit.rod(quarryG, [56 + Math.cos(a) * 2, 3.2, -14 + Math.sin(a) * 2], [56, 9, -14], 0.12, 0, { material: wood, shadow: true }); }
  }
  const QF = 52;      // quarry face x
  const quarrymen = [[-6.0, 0], [-2.2, 1], [1.8, 2]].map(([z, n]) => worker([QF - 1.0, 0, z], 10 + n, 'pick'));
  const splitBlock = kit.box(scene, [1.4, 0.8, 1.1], 0, [QF - 0.2, 0, -4.1], { material: freshStone });
  const masons = [[-8, 0], [-1, 1]].map(([z, n]) => worker([QF - 7.5, 0, z], 20 + n, 'hammer'));
  const bankers = masons.map((m, i) => { const g = new THREE.Group(); g.position.set(QF - 6.3, 0, m.position.z); scene.add(g); kit.box(g, [0.9, 0.85, 0.9], 0, [0, 0, 0], { material: woodDark }); kit.box(g, [0.9, 0.55, 0.7], 0, [0, 0.85, 0], { material: freshStone }); return g; });
  const chipMat = kit.mat(0xf6e2bc);
  const chips = []; for (let k = 0; k < 24; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.06), chipMat); scene.add(m); chips.push(m); }

  // ---------------- pond (south-west) ----------------
  const pondG = new THREE.Group(); pondG.position.set(-60, 0, 50); scene.add(pondG);
  { const bank = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.12, 30), kit.mat(0x6b8f45)); bank.scale.set(18.5, 1, 13.5); bank.position.y = 0.06; pondG.add(bank);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.1, 30), pondMat); w.scale.set(16, 1, 11); w.position.y = 0.14; pondG.add(w);
    const rl = []; const rp = rng(41); for (let k = 0; k < 90; k++) { const a = rp() * 6.283, r = 0.95 + rp() * 0.12, h = 1.2 + rp() * 1.4; rl.push({ p: [Math.cos(a) * 16 * r, h / 2, Math.sin(a) * 11 * r], s: [0.12, h, 0.12], c: [0x6f8f3a, 0x8aa04a][k % 2] }); }
    instBoxes(pondG, kit.mat(0xffffff, { unique: true }), rl, false); }

  // ---------------- lime kiln + mortar pit (north) ----------------
  const KX = 6, KZ = -54;
  const kilnG = new THREE.Group(); kilnG.position.set(KX, 0, KZ); scene.add(kilnG);
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.4, 6, 14), stoneMat(4, 2, 0xd9b896)); c.position.y = 3; c.castShadow = c.receiveShadow = true; kilnG.add(c);
    kit.box(kilnG, [1.4, 1.6, 0.4], 0, [0, 0, 3.15], { material: dark }); }
  const fireMat = kit.mat(0xff7a20, { unique: true, emissive: 0xff5a10, emissiveIntensity: 1.2 });
  const kilnTop = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.2, 14), fireMat); kilnTop.position.y = 6.05; kilnG.add(kilnTop);
  const mouthGlow = kit.box(kilnG, [1.0, 1.1, 0.1], 0, [0, 0.1, 3.38], { material: fireMat });
  const smokeMat = kit.mat(0xd8d4cc, { unique: true, transparent: true, opacity: 0.55, flatShading: true });
  const puffs = []; for (let k = 0; k < 12; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), smokeMat); kilnG.add(m); puffs.push(m); }
  const limeStack = []; { const rl = rng(61); for (let k = 0; k < 14; k++) limeStack.push({ p: [-4.5 + (k % 4) * 0.7, Math.floor(k / 4) * 0.5, 1.5 + rl() * 0.4], s: [0.6, 0.45, 0.6], c: 0xeeeae0 }); instBoxes(kilnG, kit.mat(0xffffff, { unique: true }), limeStack); }
  const MPX = KX + 7, MPZ = KZ + 6;
  const pitG = new THREE.Group(); pitG.position.set(MPX, 0, MPZ); scene.add(pitG);
  kit.box(pitG, [5, 0.5, 0.3], 0, [0, 0, -1.6], { material: woodDark }); kit.box(pitG, [5, 0.5, 0.3], 0, [0, 0, 1.6], { material: woodDark });
  kit.box(pitG, [0.3, 0.5, 3.5], 0, [-2.5, 0, 0], { material: woodDark }); kit.box(pitG, [0.3, 0.5, 3.5], 0, [2.5, 0, 0], { material: woodDark });
  const mortarMat = kit.mat(0xe6e1d6, { roughness: 0.6 });
  const mortar = kit.box(pitG, [4.7, 0.1, 3.0], 0, [0, 0.32, 0], { material: mortarMat });
  const swirl = []; for (let k = 0; k < 8; k++) { const m = kit.box(pitG, [0.5, 0.06, 0.18], 0xc9c3b4, [0, 0.4, 0], { center: true }); swirl.push(m); }
  const sandPile = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.3, 9), kit.mat(0xdcc08a, { flatShading: true })); sandPile.position.set(MPX + 4.2, 0.65, MPZ - 0.5); scene.add(sandPile);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.25, 0.5, 10), wood); bucket.position.set(MPX + 3.0, 0.25, MPZ + 1.4); scene.add(bucket);
  const mixers = [[-1.0, 2.4, 0], [1.2, -2.4, 1]].map(([dx, dz, n]) => worker([MPX + dx, 0, MPZ + dz], 30 + n, 'hoe'));

  // ---------------- wood yard (west) ----------------
  const OX = -62, OZ = -32;
  const oakG = new THREE.Group(); oakG.position.set(OX, 0, OZ); scene.add(oakG);
  const oakPivot = new THREE.Group(); oakG.add(oakPivot);
  { const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 8, 8), kit.mat(0x5b4330)); tr.position.y = 4; tr.castShadow = true; oakPivot.add(tr);
    for (const [dx, dy, dz, s] of [[0, 9.5, 0, 3.4], [1.8, 8.5, 1, 2.4], [-1.6, 8.8, -1, 2.6], [0.5, 11, -1.2, 2.2]]) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), kit.mat(0x557f36, { flatShading: true })); c.position.set(dx, dy, dz); c.castShadow = true; oakPivot.add(c); } }
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 0.5, 8), kit.mat(0xc9a06a)); stump.position.set(OX, 0.25, OZ); scene.add(stump);
  const fellers = [worker([OX - 1.6, 0, OZ + 0.4], 40, 'axe'), worker([OX + 0.2, 0, OZ + 1.8], 41, 'axe')];
  // sawpit: log on high trestles, top sawyer on the log, bottom sawyer below, long saw moving up and down
  const SPX = -50, SPZ = -22;
  const sawG = new THREE.Group(); sawG.position.set(SPX, 0, SPZ); scene.add(sawG);
  for (const dx of [-2.6, 2.6]) { kit.box(sawG, [0.2, 2.2, 0.2], 0, [dx, 0, -0.7], { material: woodDark }); kit.box(sawG, [0.2, 2.2, 0.2], 0, [dx, 0, 0.7], { material: woodDark }); kit.box(sawG, [0.3, 0.25, 1.8], 0, [dx, 2.2, 0], { material: woodDark }); }
  { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 7, 10), kit.mat(0xa67c4e)); lg.rotation.z = Math.PI / 2; lg.position.set(0, 2.85, 0); lg.castShadow = true; sawG.add(lg); }
  const saw = new THREE.Group(); sawG.add(saw); kit.box(saw, [0.5, 3.0, 0.04], 0xb8bcc0, [0, -1.5, 0], { center: true }); kit.box(saw, [0.8, 0.12, 0.12], 0, [0, 0, 0], { material: wood, center: true }); kit.box(saw, [0.8, 0.12, 0.12], 0, [0, -3, 0], { material: wood, center: true });
  const sawTop = worker([SPX + 0.6, 3.25, SPZ], 42), sawBot = worker([SPX + 0.6, 0, SPZ + 0.0], 43);
  const beams = []; { const rb = rng(71); for (let k = 0; k < 10; k++) beams.push({ p: [SPX - 8 + (k % 5) * 0.55, Math.floor(k / 5) * 0.45 + 0.22, SPZ + 6], s: [0.45, 0.42, 6.5], c: 0xb88c5a }); instBoxes(scene, kit.mat(0xffffff, { unique: true }), beams); }
  const poles = []; for (let k = 0; k < 12; k++) poles.push({ p: [SPX - 12 + (k % 6) * 0.3, Math.floor(k / 6) * 0.3 + 0.15, SPZ - 4], s: [0.16, 0.16, 8], c: 0x8a6440 }); instBoxes(scene, kit.mat(0xffffff, { unique: true }), poles);
  const chopper = worker([SPX - 5, 0, SPZ + 3], 44, 'axe');
  { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 3, 8), kit.mat(0xa67c4e)); lg.rotation.x = Math.PI / 2; lg.position.set(SPX - 3.9, 0.35, SPZ + 3); lg.castShadow = true; scene.add(lg); }
  const woodChips = []; for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.07), kit.mat(0xe6c58e)); scene.add(m); woodChips.push(m); }

  // ---------------- treadwheel crane (against the great tower, west side) ----------------
  const MX_ = -36.5, MZ_ = -16, MAST = 27.5, JIB_TIP = -28.6, WR = 2.9;
  const craneG = new THREE.Group(); scene.add(craneG);
  kit.box(craneG, [0.7, MAST, 0.7], 0, [MX_, 0, MZ_], { material: wood });
  for (const [dx, dz] of [[-3, 0], [0, 3], [0, -3]]) kit.rod(craneG, [MX_ + dx, 0, MZ_ + dz], [MX_, 9, MZ_], 0.18, 0, { material: woodDark, shadow: true });
  kit.box(craneG, [MX_ - JIB_TIP + 1.6, 0.6, 0.6], 0, [(MX_ + JIB_TIP) / 2 + 0.4, MAST - 0.6, MZ_], { material: wood });
  kit.rod(craneG, [MX_, MAST - 7, MZ_], [JIB_TIP + 1.2, MAST - 0.6, MZ_], 0.16, 0, { material: woodDark, shadow: true });
  const WX = MX_ - 4.2, WY = WR + 0.35;
  // wheel frame: A-posts each side + axle
  for (const s of [-1, 1]) { kit.rod(craneG, [WX - 2.2, 0, MZ_ + s * 1.25], [WX, WY, MZ_ + s * 1.25], 0.16, 0, { material: woodDark, shadow: true }); kit.rod(craneG, [WX + 2.2, 0, MZ_ + s * 1.25], [WX, WY, MZ_ + s * 1.25], 0.16, 0, { material: woodDark, shadow: true }); }
  const wheel = new THREE.Group(); wheel.position.set(WX, WY, MZ_); craneG.add(wheel);
  { for (const s of [-1, 1]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(WR, 0.13, 6, 32), woodLight); rim.position.z = s * 0.85; rim.castShadow = true; wheel.add(rim);
      for (let k = 0; k < 8; k++) { const sp = kit.box(wheel, [0.14, WR * 2, 0.14], 0, [0, 0, s * 0.85], { material: wood, center: true }); sp.rotation.z = k / 8 * Math.PI; } }
    for (let k = 0; k < 28; k++) { const a = k / 28 * 6.283; const sl = kit.box(wheel, [0.32, 0.07, 1.8], 0, [Math.cos(a) * (WR - 0.05), Math.sin(a) * (WR - 0.05), 0], { material: (k % 2 ? wood : woodLight), center: true }); sl.rotation.z = a + Math.PI / 2; }
    const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 2.8, 10), woodDark); ax.rotation.x = Math.PI / 2; wheel.add(ax); }
  // rope: drum → mast top → along the jib (static) and tip → block (dynamic)
  const ropeMat = kit.mat(0xd8c49a);
  kit.rod(craneG, [WX, WY, MZ_ - 0.2], [MX_, MAST - 0.3, MZ_ - 0.2], 0.05, 0, { material: ropeMat });
  kit.rod(craneG, [MX_, MAST - 0.25, MZ_ - 0.2], [JIB_TIP, MAST - 0.25, MZ_ - 0.2], 0.05, 0, { material: ropeMat });
  const ropeDown = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6), ropeMat); ropeDown.geometry.translate(0, -0.5, 0); ropeDown.position.set(JIB_TIP, MAST - 0.25, MZ_ - 0.2); craneG.add(ropeDown);
  const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.3, 10), woodDark); pulley.rotation.x = Math.PI / 2; pulley.position.set(JIB_TIP, MAST - 0.25, MZ_ - 0.2); craneG.add(pulley);
  const liftBlock = new THREE.Group(); craneG.add(liftBlock);
  kit.box(liftBlock, [1.5, 0.8, 1.0], 0, [0, -1.1, 0], { material: freshStone });
  for (const s of [-1, 1]) kit.rod(liftBlock, [0, 0, 0], [s * 0.55, -0.7, 0], 0.04, 0, { material: ropeMat });
  const BLOCK_Y0 = 1.95, BLOCK_Y1 = GT_TOP + 2.2;
  const walkers = [worker([WX - 0.35, 0.3, MZ_ - 0.4], 50), worker([WX + 0.35, 0.3, MZ_ + 0.4], 51)];
  const craneMeshes = []; craneG.traverse(o => o.isMesh && craneMeshes.push(o));
  const ground1 = []; // block-on-ground pile next to the crane
  { const rl = rng(81); for (let k = 0; k < 6; k++) ground1.push({ p: [JIB_TIP - 1.5 - rl() * 3, 0.35, MZ_ + 2 + rl() * 3], s: [1.4, 0.7, 0.9], ry: rl(), c: 0xe9c48f }); instBoxes(craneG, kit.mat(0xffffff, { unique: true }), ground1); }

  // ---------------- workshops along the south (S11) ----------------
  const WZ = 40;
  const shopG = new THREE.Group(); scene.add(shopG);
  const leanTo = (x, w) => { const g = new THREE.Group(); g.position.set(x, 0, WZ - 2.2); shopG.add(g); for (const dx of [-w / 2, w / 2]) for (const dz of [-1.6, 1.6]) kit.box(g, [0.2, dz < 0 ? 3.4 : 2.6, 0.2], 0, [dx, 0, dz], { material: woodDark }); const r = kit.box(g, [w + 0.6, 0.18, 3.8], 0x8a6440, [0, 3.0, 0], { center: true }); r.rotation.x = -0.2; return g; };
  leanTo(-26, 5); leanTo(-13, 6); leanTo(-38, 6);
  // forge
  const hearth = kit.box(shopG, [1.6, 0.9, 1.2], 0, [-27, 0, WZ - 2.6], { material: stoneMat(1, 1, 0xc9a98a) });
  const coals = kit.box(shopG, [1.3, 0.1, 0.9], 0, [-27, 0.9, WZ - 2.6], { material: fireMat });
  const anvil = new THREE.Group(); anvil.position.set(-25, 0, WZ - 1.2); shopG.add(anvil); kit.box(anvil, [0.5, 0.6, 0.5], 0, [0, 0, 0], { material: woodDark }); kit.box(anvil, [0.8, 0.25, 0.35], 0x3a3e44, [0, 0.6, 0]);
  const hotBar = kit.box(anvil, [0.5, 0.06, 0.08], 0, [0.05, 0.85, 0], { material: fireMat });
  const smith = worker([-25.9, 0, WZ - 1.2], 60, 'hammer');
  const sparks = []; for (let k = 0; k < 12; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), fireMat); scene.add(m); sparks.push(m); }
  // carpenters at a beam on trestles
  const cBeam = kit.box(shopG, [5, 0.4, 0.45], 0, [-13, 0.9, WZ - 1.6], { material: kit.mat(0xb88c5a) });
  for (const dx of [-2, 2]) kit.box(shopG, [0.2, 0.9, 0.9], 0, [-13 + dx, 0, WZ - 1.6], { material: woodDark });
  const carps = [worker([-14.2, 0, WZ - 0.6], 61, 'hammer'), worker([-11.6, 0, WZ - 0.6], 62, 'hammer')];
  // rope walk: long strands between two posts, a rope maker walking backward, a boy turning the crank
  for (const x of [-4, 24]) kit.box(shopG, [0.3, 1.4, 1.2], 0, [x, 0, WZ - 1], { material: woodDark });
  const strands = [-0.25, 0, 0.25].map(dz => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 5), ropeMat); m.geometry.translate(0, 0.5, 0); m.rotation.z = -Math.PI / 2; m.position.set(-4, 1.15, WZ - 1 + dz); shopG.add(m); return m; });
  const crank = new THREE.Group(); crank.position.set(-4.3, 1.15, WZ - 1); shopG.add(crank); kit.box(crank, [0.1, 0.9, 0.1], 0, [0, 0, 0], { material: wood, center: true }); kit.box(crank, [0.4, 0.1, 0.1], 0, [0.15, 0.42, 0], { material: wood, center: true });
  const roper = worker([10, 0, WZ - 0.7], 63), cranker = worker([-5.2, 0, WZ - 0.5], 64);
  // masons' lodge benches with blocks + a mason
  const lodgeMason = worker([-38.5, 0, WZ - 1.2], 65, 'hammer');
  kit.box(shopG, [1.0, 0.85, 1.0], 0, [-37.2, 0, WZ - 1.2], { material: woodDark }); kit.box(shopG, [0.9, 0.5, 0.7], 0, [-37.2, 0.85, WZ - 1.2], { material: freshStone });
  // site walkers (carrying, pushing) around the castle for life
  const siteWalkers = [0, 1, 2, 3, 4, 5].map(n => worker([0, 0, 0], 70 + n));
  const wallMasons = [[6, WT, -HC], [-8, WT, -HC], [HC, WT, 8], [GT_X + 2, GT_TOP + 0.05, GT_Z + 3], [GT_X - 3, GT_TOP + 0.05, GT_Z - 1]].map((p, n) => worker(p, 80 + n, 'hammer'));

  // ---------------- visitors (S15) ----------------
  const VCOL = [0xe0563a, 0x3f8fd0, 0xf0c02e, 0x9a5fc0, 0x2fa08f, 0xf08a3a, 0xd04a7a, 0x5a8adf, 0x7ac05a, 0xffffff];
  const visitors = VCOL.map((c, n) => soldier(kit, scene, [0, 0, 0], c, n * 1.1, { hat: n % 4 === 0, pants: [0x2a3a5a, 0x3a3a3a, 0x6a5a4a][n % 3] }));

  // ---------------- far-away set (S1, S2): perfect stone, long road, ox carts ----------------
  const FX = 900;
  const farG = new THREE.Group(); scene.add(farG);
  const ROAD = [[FX, 0, -620], [FX - 30, 0, -470], [FX + 25, 0, -320], [FX - 15, 0, -170], [FX + 10, 0, -30], [FX - 5, 0, 120], [FX, 0, 300]];
  const RLEN = polyLen(ROAD);
  { for (let i = 1; i < ROAD.length; i++) { const a = ROAD[i - 1], b = ROAD[i], L = Math.hypot(b[0] - a[0], b[2] - a[2]); const m = new THREE.Mesh(new THREE.PlaneGeometry(L + 6, 6), dirtMat); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(b[2] - a[2], b[0] - a[0]); m.position.set((a[0] + b[0]) / 2, 0.05, (a[2] + b[2]) / 2); m.receiveShadow = true; farG.add(m); } }
  // the far quarry: pale limestone cliff + stacks of perfect blocks
  { const m = new THREE.Mesh(new THREE.BoxGeometry(160, 40, 50), rockMat(10, 3)); m.material.color.set(0xfff4e6); m.position.set(FX, 20, -680); m.castShadow = m.receiveShadow = true; farG.add(m);
    const bl = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 3; k++) bl.push({ p: [FX - 22 + i * 7.5 + (i > 2 ? 14 : 0), 0.6 + k * 1.22, -640 + j * 3.2], s: [1.8, 1.2, 1.2], c: 0xfaf3e6 });
    instBoxes(farG, kit.mat(0xffffff, { unique: true }), bl); }
  { const tl = [], hl = [], rf = rng(91); for (let k = 0; k < 600; k++) { const f = rf(), q = along(ROAD, f), side = rf() < 0.5 ? -1 : 1, off = 8 + rf() * 60; tl.push([q[0] + side * off, q[2] + (rf() - 0.5) * 10]); }
    for (let k = 0; k < 90; k++) { const x = FX - 400 + rf() * 800, z = -650 + rf() * 900; if (Math.abs(x - FX) < 40) continue; hl.push({ p: [x, 0.9, z], s: [30 + rf() * 40, 1.8, 2.2], ry: rf() < 0.5 ? 0 : Math.PI / 2, c: 0x4f7a38 }); }
    instBoxes(farG, kit.mat(0xffffff, { unique: true }), hl);
    const tM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.4, 4, 6), kit.mat(0x5b4330, { unique: true }), tl.length), cM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.6, 0), kit.mat(0x5f8f42, { unique: true, flatShading: true }), tl.length), d = new THREE.Object3D();
    tl.forEach(([x, z], i) => { d.position.set(x, 2, z); d.scale.set(1, 1, 1); d.rotation.set(0, 0, 0); d.updateMatrix(); tM.setMatrixAt(i, d.matrix); d.position.set(x, 5.4, z); d.rotation.set(i, i * 2, 0); d.updateMatrix(); cM.setMatrixAt(i, d.matrix); });
    tM.castShadow = cM.castShadow = true; farG.add(tM, cM); }
  const oxCart = () => {
    const g = new THREE.Group(); farG.add(g);
    // ox (faces +x in local space), cart behind it
    const ox = new THREE.Group(); ox.position.x = 2.6; g.add(ox);
    kit.box(ox, [2.2, 1.1, 1.0], 0xc9b28a, [0, 0.9, 0]); kit.box(ox, [0.7, 0.6, 0.6], 0xb8a07a, [1.35, 1.3, 0]);
    for (const s of [-1, 1]) { const h = kit.box(ox, [0.1, 0.1, 0.5], 0xeee6d4, [1.45, 1.75, s * 0.4], { center: true }); h.rotation.x = s * 0.5; }
    const legs = []; for (const [dx, dz] of [[0.8, 0.35], [0.8, -0.35], [-0.8, 0.35], [-0.8, -0.35]]) { const p = new THREE.Group(); p.position.set(dx, 0.9, dz); ox.add(p); kit.box(p, [0.22, 0.9, 0.22], 0xa8906a, [0, -0.9, 0]); legs.push(p); }
    kit.box(g, [3.0, 0.12, 0.12], 0, [0.9, 1.0, 0], { material: woodDark });
    kit.box(g, [2.8, 0.25, 1.8], 0, [-0.6, 0.95, 0], { material: wood });
    kit.box(g, [1.6, 0.9, 1.1], 0, [-0.6, 1.2, 0], { material: kit.mat(0xfaf3e6) });
    const wheels = []; for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(-0.6, 0.75, s * 1.05); g.add(w); const r = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.08, 6, 16), woodDark); w.add(r); for (let k = 0; k < 3; k++) { const sp = kit.box(w, [0.08, 1.4, 0.06], 0, [0, 0, 0], { material: wood, center: true }); sp.rotation.z = k / 3 * Math.PI; } wheels.push(w); }
    const driver = soldier(kit, g, [3.4, 0, 1.2], 0x8a5a3a, 3, { hat: true, pants: 0x4a3a2a });
    return { g, legs, wheels, driver };
  };
  const carts = [0, 1, 2, 3, 4, 5, 6, 7].map(() => oxCart());
  const CART_V = 1.1;      // m/s: painfully slow
  const cartD = (n, t) => 60 + n * 70 + t * CART_V;     // distance along the road from the far quarry

  // ---------------- Gus ----------------
  const GS = 0.5, GCS = 0.72;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  gus.children.forEach(o => {
    if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === 0.04) { o.scale.set(1.5, 2.6, 1.5); o.position.y = 0.39; }
    else o.position.y += 0.26;
  });
  for (const z of [0.15, -0.15]) kit.box(gus, [0.26, 0.05, 0.12], 0xe0705a, [0.12, 0, z]);
  const gusWings = gus.children.filter(o => o.userData.side);
  const foldWings = () => gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
  // tape roll in his beak (S14)
  const tape = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.07, 6, 14), kit.mat(0xf4f0e2)); tape.position.set(1.12, 1.4, 0); tape.rotation.y = Math.PI / 2; gus.add(tape); tape.visible = false;
  // the calendar board on a post by the workshops
  const CB = new THREE.Vector3(4.0, 0, 46.5);
  const calG = new THREE.Group(); calG.position.copy(CB); scene.add(calG);
  kit.box(calG, [0.16, 3.0, 0.16], 0, [0, 0, -0.12], { material: woodDark });
  kit.box(calG, [1.35, 1.6, 0.08], 0, [0, 1.75, -0.02], { material: woodLight });
  const pageTex = (txt, sub) => { const c = document.createElement('canvas'); c.width = 256; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, 256, 300); g.fillStyle = '#c8402e'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#fff'; g.font = '800 40px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(sub, 128, 34); g.fillStyle = '#222'; g.font = '800 150px Poppins'; g.fillText(txt, 128, 190); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const PW = 1.15, PH = 1.35;
  const pages = ['23', '24', '25'].map((txt, i) => { const piv = new THREE.Group(); piv.position.set(0, 3.25, 0.05 + (2 - i) * 0.005); calG.add(piv); const m = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshStandardMaterial({ map: pageTex(txt, 'YEAR'), side: THREE.DoubleSide, roughness: 0.9 })); m.position.y = -PH / 2; piv.add(m); return piv; });
  // the taped-on strip of extra pages (26..33) unrolling down from the bottom of the board
  const stripTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 1600; const g = c.getContext('2d'); for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#f6efdc' : '#fbf6ea'; g.fillRect(0, k * 200, 256, 200); g.fillStyle = '#c8402e'; g.fillRect(0, k * 200, 256, 34); g.fillStyle = '#222'; g.font = '800 120px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(26 + k), 128, k * 200 + 118); g.fillStyle = 'rgba(230,220,180,0.9)'; g.fillRect(40, k * 200 - 8, 176, 18); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const stripPiv = new THREE.Group(); stripPiv.position.set(0, 1.75 + 0.02, 0.06); calG.add(stripPiv);
  const STRIP_L = 8 * 0.95;
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(PW * 0.95, STRIP_L), new THREE.MeshStandardMaterial({ map: stripTex, side: THREE.DoubleSide, roughness: 0.9 })); strip.geometry.translate(0, -STRIP_L / 2, 0); stripPiv.add(strip);
  // the floor part of the strip, curling away along the ground
  const stripFloor = new THREE.Mesh(new THREE.PlaneGeometry(PW * 0.95, 4), new THREE.MeshStandardMaterial({ map: stripTex.clone(), side: THREE.DoubleSide, roughness: 0.9 })); stripFloor.material.map.repeat.set(1, 0.5); stripFloor.material.map.offset.set(0, 0); stripFloor.material.map.needsUpdate = true;
  stripFloor.geometry.translate(0, -2, 0); stripFloor.rotation.x = -Math.PI / 2; stripFloor.position.set(0, 0.06, 0.12); calG.add(stripFloor);
  const crate = kit.box(scene, [0.9, 0.9, 0.9], 0, [CB.x + 1.15, 0, CB.z + 0.3], { material: wood });
  const GC = new THREE.Vector3(CB.x + 1.15, 0.92, CB.z + 0.3);       // Gus on the crate
  const bGus = kit.bubble(scene, 'More pages!', [0, 0, 0], 0.62), bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.3);
  [bGus, bNext].forEach(b => (b.visible = false));
  const GF = new THREE.Vector3(16, 0.02, 60);      // final spot: the meadow south of the visitors' path
  { const tf = [], rt = rng(103); for (let k = 0; k < 1600; k++) { const x = GF.x + (rt() - 0.5) * 30, z = GF.z + 0.6 - rt() * 16; if (Math.hypot(x - GF.x, z - GF.z) < 0.7) continue; const h = 0.08 + rt() * 0.16; tf.push({ p: [x, h / 2, z], s: [0.04 + rt() * 0.05, h, 0.04 + rt() * 0.05], ry: rt() * 3, rz: (rt() - 0.5) * 0.5, c: [0x4f7d3a, 0x7aa84a, 0x9cc060, 0x3f6a30][k % 4] }); } instBoxes(scene, kit.mat(0xffffff, { unique: true }), tf, false);
    const fl = [], rf2 = rng(101); for (let k = 0; k < 60; k++) { const a = Math.PI + rf2() * Math.PI, r = 3 + rf2() * 9; fl.push({ p: [GF.x + Math.cos(a) * r, 0.12, GF.z - 2 + Math.sin(a) * r], s: [0.1, 0.1, 0.1], c: [0xffffff, 0xf3d040, 0xd86a9a][k % 3] }); } instBoxes(scene, kit.mat(0xffffff, { unique: true }), fl, false); }

  // ---------------- HUD labels ----------------
  const hud = [];
  const H = (text, a, b, oy = 0.74, size = 1.0, ox = 0, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], size, opts); s.visible = false; hud.push({ s, a, b, ox, oy }); return s; };
  const GOLD = { color: '#ffd24a' }, RED = { color: '#ffb0a0' }, BLUE = { color: '#bfe8ff' };
  H('BURGUNDY, FRANCE', 0.15, wPower - 0.1, 1.12, 0.85);
  H('NO POWER TOOLS', wPower - 0.1, wTrucks - 0.1, 0.74, 1.05, 0, RED);
  H('NO TRUCKS', wTrucks - 0.1, wCranes - 0.1, 0.74, 1.2, 0, RED);
  H('NO CRANES', wCranes - 0.1, T0(1), 0.74, 1.2, 0, RED);
  H('FAR AWAY', wFar - 0.1, T0(2), 0.74, 1.3, 0, RED);
  H('BY OX CART', wCart - 0.2, T0(3), 1.12, 1.0);
  H('FOR DAYS', wDays - 0.1, T0(3), 0.74, 1.3, 0, RED);
  H('QUARRY', wQuarry - 0.1, wForest - 0.1, 0.74, 1.3, 0, GOLD);
  H('OAK FOREST', wForest - 0.1, wPond - 0.1, 0.74, 1.2, 0, GOLD);
  H('POND', wPond - 0.1, T0(4), 0.74, 1.3, 0, BLUE);
  H('SANDSTONE', wSplit - 0.1, T0(5), 1.12, 1.0, 0, GOLD);
  H('BY HAND', wHand - 0.1, T0(5), 0.74, 1.3);
  H('GLUE?', wGlue - 0.1, wKiln - 0.1, 0.74, 1.3, 0, RED);
  H('LIME KILN', wKiln - 0.1, T0(6), 1.12, 1.05, 0, GOLD);
  H('LIME + SAND + WATER', wMortar - 0.3, T0(6), 0.74, 0.8);
  H('OAK', wOak - 0.1, T0(7), 1.12, 1.3, 0, GOLD);
  H('AXES + SAWS', wAxes - 0.1, T0(7), 0.74, 1.0);
  H('NO ENGINE?', wMotor - 0.2, wWalk - 0.1, 0.74, 1.15, 0, RED);
  H('TREADWHEEL', wWalk - 0.1, T0(8), 0.74, 1.15, 0, GOLD);
  H('PEOPLE POWER', wWheel - 0.1, T0(8), 1.12, 0.95);
  H('≈450 KG', wKilos - 0.1, T0(9), 0.74, 1.35, 0, GOLD);
  H('1228', w1228 - 0.1, T0(10), 1.12, 1.4, 0, GOLD);
  H('ROYAL PLAN', wPlan - 0.2, T0(10), 0.74, 1.15);
  H('4 CURTAIN WALLS', wWalls - 0.1, wGateh - 0.1, 1.12, 0.95);
  H('ROUND TOWERS', wRound - 0.1, wGateh - 0.1, 0.74, 1.05, 0, GOLD);
  H('GATEHOUSE', wGateh - 0.1, T0(11), 1.12, 1.1);
  H('GREAT TOWER', wGreat - 0.1, T0(11), 0.74, 1.15, 0, GOLD);
  H('≈40 BUILDERS', w40 - 0.1, T0(12), 0.74, 1.15, 0, GOLD);
  H('ROPE MAKERS', wRopeM - 0.2, T0(12), 1.12, 0.95);
  H('BLACKSMITHS', wSmith - 0.1, wRopeM - 0.2, 1.12, 0.95);
  H('VISITORS WELCOME', wVisit - 0.1, T0(16), 0.74, 0.95, 0, GOLD);
  H('GUÉDELON CASTLE', T0(TITLE) + 0.4, T0(LAST), 1.12, 1.15);
  H('Burgundy · France', T0(TITLE) + 0.9, T0(LAST), 0.76, 0.75);

  // timeline (S12-S13): a HUD bar with year ticks, drawn on top
  const tl = new THREE.Group(); scene.add(tl); tl.visible = false;
  const TLW = 8.4, X0 = -TLW / 2, yr = y => X0 + (y - 1997) / (2031 - 1997) * TLW;
  const hudM = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthTest: false, depthWrite: false, fog: false });
  const tlBg = new THREE.Mesh(new THREE.PlaneGeometry(TLW + 0.3, 0.42), hudM(0x1a1a1a, 0.6)); tl.add(tlBg);
  const tlFill = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.3), hudM(0xffd24a)); tlFill.geometry.translate(0.5, 0, 0); tlFill.position.x = X0; tl.add(tlFill);
  const tlOver = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.3), hudM(0xff7a5a)); tlOver.geometry.translate(0.5, 0, 0); tlOver.position.set(yr(2022), 0, 0.001); tl.add(tlOver);
  const tick22 = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.7), hudM(0xffffff)); tick22.position.set(yr(2022), 0, 0.002); tl.add(tick22);
  const flag = new THREE.Group(); tl.add(flag); { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.9), hudM(0xffffff)); p.position.y = 0.45; flag.add(p); const f = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.3), hudM(0xe23b2e)); f.position.set(0.24, 0.75, 0); flag.add(f); }
  const tlL = (text, x, y, size, opts) => { const s = kit.label(tl, text, [x, y, 0.003], size, opts); s.material.depthTest = false; s.visible = false; return s; };
  const l1997 = tlL('1997', X0 + 0.55, 0.62, 0.55), l25 = tlL('25 YEARS', (X0 + yr(2022)) / 2, -0.6, 0.6, GOLD), l2022 = tlL('2022', yr(2022), 0.62, 0.5), l2030 = tlL('2030?', yr(2030), -0.6, 0.6, RED);
  tl.traverse(o => { o.renderOrder = 11; });

  // ---------------- timeline of the scene ----------------
  let curSi = 0;
  const CRANE_SI = new Set([0, 7, 8, 11, 12, 13, 14, 15, 16, 17]);
  on(t => {
    const si = sidx(t); curSi = si;
    setGolden(prog(t, T0(TITLE) - 0.3, 1.6));
    pondTex.offset.set(t * 0.03, t * 0.02);

    // --- castle state ---
    castle.visible = si !== 3 && si !== 1 && si !== 2;
    let wallK = 1, cornerK = [1, 1, 1], gateK = 1, greatK = 1, hallK = 1, scafK = 1;
    if (si === 9) { wallK = prog(t, wPlan - 0.5, 0.9, ease.out) * 0.999 + 0.001; cornerK = [0, 0, 0]; gateK = 0; greatK = 0; hallK = 0; scafK = 0; }
    if (si === 10) { wallK = 1; cornerK = [0, 1, 2].map(i => popK(t, wRound - 0.2 + i * 0.15, 0.45)); gateK = popK(t, wGateh - 0.15, 0.45); greatK = prog(t, wGreat - 0.2, 0.9, ease.out); hallK = popK(t, wWalls + 0.2, 0.5); scafK = 0; }
    wallsG.scale.y = Math.max(0.001, wallK); wallsG.visible = wallK > 0.002;
    corners.forEach((g, i) => { g.scale.set(1, Math.max(0.001, cornerK[i]), 1); g.visible = cornerK[i] > 0.01; });
    gateG.scale.set(1, Math.max(0.001, gateK), 1); gateG.visible = gateK > 0.01;
    greatG.scale.set(1, Math.max(0.001, greatK), 1); greatG.visible = greatK > 0.01; greatG.position.set(GT_X * (1 - 1), 0, 0);
    hallG.scale.set(1, Math.max(0.001, hallK), 1); hallG.visible = hallK > 0.01;
    scaffG.visible = scafK > 0;
    // plan lines (S9 only, start of S10 fading)
    planLines.forEach((g, i) => { const k = si === 9 ? prog(t, w1228 - 0.3 + i * 0.25, 0.5, ease.out) : 0; g.visible = k > 0.01; g.userData.m.scale.x = Math.max(0.01, g.userData.len * k); });
    planCircles.forEach((m, i) => { const k = si === 9 ? popK(t, w1228 + 0.9 + i * 0.12, 0.4) : 0; m.visible = k > 0.01; m.scale.setScalar(Math.max(0.01, k)); });
    planMat.emissiveIntensity = 0.7 + 0.3 * Math.sin(t * 8);

    // --- S3: site features pop in ---
    const pk = (a) => (si === 3 ? popK(t, a - 0.3, 0.5) : 1);
    { const k = pk(wQuarry); quarryG.scale.set(1, Math.max(0.001, k), 1); quarryG.visible = k > 0.01; }
    { const k = pk(wForest); forestG.scale.set(1, Math.max(0.001, k), 1); forestG.visible = k > 0.01 && si !== 1 && si !== 2; }
    { const k = pk(wPond); pondG.scale.set(Math.max(0.001, k), 1, Math.max(0.001, k)); pondG.visible = k > 0.01; }
    farG.visible = si === 1 || si === 2;
    [shopG, kilnG, pitG, sawG, calG].forEach(g => (g.visible = si > 3 || si === 0));
    const siteVis = si !== 1 && si !== 2 && si !== 3;

    // --- quarry crew (S4 and in the background) ---
    quarrymen.forEach((p, n) => { p.visible = siteVis; const ud = p.userData; resetPose(ud); p.rotation.y = 0; swing(ud, t, 5.2, n * 2.1, 0.5, 2.9, true); });
    { const k = si === 4 ? prog(t, wSplit + 0.1, 0.8, ease.out) : 0; splitBlock.visible = siteVis; splitBlock.position.set(QF - 0.2 - k * 1.6, 0, -4.1); splitBlock.rotation.z = si === 4 ? Math.sin(Math.min(1, k * 2) * Math.PI) * 0.12 : 0; }
    masons.forEach((p, n) => { p.visible = siteVis; const ud = p.userData; resetPose(ud); p.rotation.y = 0; swing(ud, t, 9, n * 1.7, 0.8, 1.9); });
    bankers.forEach(b => (b.visible = siteVis));
    chips.forEach((c, k) => { const m = masons[k % 2]; const ph = ((t * 1.5 + k * 0.137) % 1); c.visible = siteVis && si >= 4; c.position.set(m.position.x + 1.15 + ph * (0.4 + (k % 3) * 0.3), 1.45 + Math.sin(ph * Math.PI) * 0.6 - ph * 0.4, m.position.z + ((k % 5) - 2) * 0.12 * (1 + ph)); c.rotation.set(t * 9 + k, t * 7, 0); });

    // --- kiln + mortar (S5 and background) ---
    fireMat.emissiveIntensity = 1.0 + 0.4 * Math.sin(t * 11) + 0.2 * Math.sin(t * 23);
    puffs.forEach((m, k) => { const ph = ((t * 0.35 + k / puffs.length) % 1); m.position.set(Math.sin(k * 2.3 + t * 0.5) * (0.6 + ph * 2), 6.4 + ph * 12, Math.cos(k * 1.7) * (0.6 + ph * 1.5) + ph * 3); m.scale.setScalar(0.7 + ph * 2.4); m.rotation.set(t * 0.3 + k, k, 0); });
    smokeMat.opacity = 0.5;
    swirl.forEach((m, k) => { const a = t * 2.2 + k / swirl.length * 6.283; m.position.set(Math.cos(a) * 1.6, 0.4, Math.sin(a) * 0.9); m.rotation.y = -a; });
    mixers.forEach((p, n) => { const ud = p.userData; resetPose(ud); p.visible = siteVis; p.rotation.y = n ? Math.PI / 2 : -Math.PI / 2; const k = Math.sin(t * 3.4 + n * Math.PI); ud.arms[0].rotation.z = 0.9 + k * 0.45; ud.arms[1].rotation.z = 0.9 + k * 0.45; ud.body.rotation.z = -0.25 - k * 0.12; });

    // --- wood yard (S6 and background) ---
    { const k = si === 6 ? prog(t, wOak - 0.1, 1.6, ease.in) : si > 6 || si === 0 ? 1 : 0; oakPivot.rotation.z = -k * Math.PI / 2 * 0.98; oakPivot.position.y = k > 0.97 ? 0.35 : 0; oakG.visible = siteVis; }
    fellers.forEach((p, n) => { const ud = p.userData; resetPose(ud); p.visible = siteVis; p.rotation.y = n ? Math.PI / 2 + 0.3 : 0.1; const chop = si !== 6 || t < wOak + 0.2; if (chop) swing(ud, t, 6, n * 2.5, 0.4, 2.8, true); else { ud.arms[0].rotation.z = 0.3; ud.head.rotation.z = 0.4; } });
    { const k = Math.sin(t * 6.5); saw.position.set(0.3, 3.3 + k * 0.55, 0); const ut = sawTop.userData, ub = sawBot.userData; resetPose(ut); resetPose(ub); sawTop.rotation.y = 0; sawBot.rotation.y = Math.PI; ut.arms.forEach(a => (a.rotation.z = 0.6 + k * 0.35)); ub.arms.forEach(a => (a.rotation.z = 2.4 - k * 0.35)); sawTop.position.y = 3.27 + k * 0.08; sawBot.visible = sawTop.visible = siteVis; }
    { const ud = chopper.userData; resetPose(ud); chopper.visible = siteVis; swing(ud, t, 5.5, 1, 0.3, 2.9, true); }
    woodChips.forEach((c, k) => { const ph = ((t * 1.2 + k * 0.1) % 1); c.visible = siteVis; c.position.set(SPX - 3.9 + (k % 3 - 1) * 0.2 + ph * 0.6, 0.6 + Math.sin(ph * Math.PI) * 0.9, SPZ + 3 + (k % 4 - 1.5) * 0.25 * (1 + ph)); c.rotation.set(t * 8 + k, t * 5, 0); });

    // --- treadwheel crane ---
    craneG.visible = CRANE_SI.has(si);
    { const k = si === 7 ? popK(t, wTwist - 0.25, 0.6) : 1; craneG.scale.setScalar(Math.max(0.001, k)); craneG.position.set(MX_ * (1 - k), 0, MZ_ * (1 - k)); }
    let lift;      // 0..1 block height
    if (si === 7) lift = 0;
    else if (si === 8) lift = prog(t, T0(8) + 0.2, (S[9].t0 - T0(8)) - 0.5, ease.inOut);
    else lift = ((t * 0.09) % 1);
    const walking = si !== 7 || t > wWalk - 0.3;
    const by = lerp(BLOCK_Y0, BLOCK_Y1, lift);
    liftBlock.position.set(JIB_TIP, by, MZ_ - 0.2); liftBlock.rotation.y = Math.sin(t * 1.3) * 0.15;
    ropeDown.scale.y = Math.max(0.05, MAST - 0.25 - by);
    wheel.rotation.z = walking ? -(by - BLOCK_Y0) / 2.2 - (si === 7 ? (t - wWalk) * 0.9 : 0) : 0;
    walkers.forEach((p, n) => { const ud = p.userData; resetPose(ud); p.visible = craneG.visible && (si !== 7 || t > wWalk - 0.6); p.rotation.y = Math.PI; ud.walk(t, walking, 5.2); p.position.set(WX - 0.35 + n * 0.7, WY - WR + 0.1, MZ_ - 0.45 + n * 0.9); });

    // --- workshops ---
    { const ud = smith.userData; resetPose(ud); smith.rotation.y = 0; swing(ud, t, 7.5, 0, 0.7, 2.4); }
    sparks.forEach((s, k) => { const ph = ((t * 1.9 + k / sparks.length) % 1); s.position.set(-25 + Math.cos(k * 2.1) * ph * 0.9, 0.95 + Math.sin(ph * Math.PI) * 0.7, WZ - 1.2 + Math.sin(k * 1.3) * ph * 0.9); s.visible = ph < 0.6; });
    carps.forEach((p, n) => { const ud = p.userData; resetPose(ud); p.rotation.y = Math.PI / 2; swing(ud, t, 8, n * 1.9, 0.6, 2.2); });
    { const rk = (t * 0.25) % 1, rx = lerp(6, 22, rk); roper.position.x = rx; roper.rotation.y = 0; roper.userData.walk(t, true, 4); strands.forEach((m, k) => { m.scale.y = rx - 0.4 - (-4); m.rotation.x = Math.sin(t * 9 + k) * 0.02; }); crank.rotation.x = t * 7; const uc = cranker.userData; resetPose(uc); cranker.rotation.y = 0; uc.arms[0].rotation.z = 1.4 + Math.sin(t * 7) * 0.5; }
    { const ud = lodgeMason.userData; resetPose(ud); lodgeMason.rotation.y = 0; swing(ud, t, 8.5, 0.4, 0.8, 1.9); }
    // site walkers: loop between the quarry track and the castle gate carrying blocks on handbarrows
    siteWalkers.forEach((p, n) => {
      p.visible = siteVis; const ud = p.userData; resetPose(ud);
      const ph = ((t * 0.045 + n / siteWalkers.length) % 1), pts = [[50, 0, -9], [22, 0, -6], [24, 0, 22], [4, 0, 27], [-24, 0, 26], [-30, 0, -10], [-24, 0, -30], [10, 0, -30], [24, 0, -20], [50, 0, -9]];
      const q = along(pts, ph); p.position.set(q[0], 0, q[2]); p.rotation.y = -q[3]; ud.walk(t, true, 7); ud.arms[0].rotation.z = 0.5;
    });
    wallMasons.forEach((p, n) => { const ud = p.userData; resetPose(ud); p.visible = siteVis && (si !== 9 && si !== 10); p.rotation.y = n * 1.3; swing(ud, t, 7, n, 0.8, 2.0); });

    // --- visitors on the south path ---
    visitors.forEach((p, n) => {
      const ud = p.userData; resetPose(ud);
      p.visible = siteVis && si >= 11;
      if (!p.visible) return;
      const x = -70 + ((t - T0(11)) * 1.5 + n * 6.5) % 140;
      p.position.set(x, 0.02, 33 + ((n % 3) - 1) * 0.9); p.rotation.y = 0; ud.walk(t, true, 6.5);
      if (si === LAST) { const dirn = n % 2 ? 1 : -1; p.position.set(GF.x + dirn * (((t * 1.8 + n * 3.1) % 30) - 15), 0.02, GF.z - 5.5 - (n % 4) * 1.3); ud.walk(t, true, 8); p.rotation.y = dirn > 0 ? 0 : Math.PI; }
      ud.head.rotation.y = 0.6 + Math.sin(t + n) * 0.3;
    });

    // --- far set: ox carts crawling along the road ---
    carts.forEach((c, n) => {
      const d = cartD(n, t), q = along(ROAD, d / RLEN), q2 = along(ROAD, (d + 1) / RLEN);
      c.g.position.set(q[0], 0.05, q[2]); c.g.rotation.y = -Math.atan2(q2[2] - q[2], q2[0] - q[0]);
      c.legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 4.5 + i * Math.PI * (i < 2 ? 1 : -1) + n) * 0.35));
      c.wheels.forEach(w => (w.rotation.z = -d / 0.7));
      c.driver.userData.walk(t, true, 4.5); c.driver.rotation.y = 0;
    });

    // --- Gus: calendar gag (S14) and final spot (LAST) ---
    gus.visible = si === 14 || si === LAST;
    crate.visible = siteVis;
    gus.scale.setScalar(GS); gus.rotation.set(0, 0, 0); gusWings.forEach(w => { w.scale.set(1, 1, 1); w.rotation.set(0, 0, 0); });
    tape.visible = false;
    // calendar pages: before S14 show 25 (others flipped away); in S14 flip 23 → 24 → 25, then the strip unrolls
    {
      const flipK = i => (si < 14 ? 1 : si > 14 ? 1 : prog(t, T0(14) + 0.4 + i * 0.55, 0.35, ease.in));
      pages.forEach((pv, i) => { if (i === 2) { pv.rotation.x = 0; pv.visible = true; return; } const k = flipK(i); pv.rotation.x = -k * Math.PI * 0.95; pv.visible = k < 0.999; });
      const sk = si < 14 ? 0 : si > 14 ? 1 : prog(t, wTaping - 0.1, Math.max(0.8, S[15].t0 - wTaping - 0.4), ease.out);
      const L = Math.min(1.75 + 0.02, sk * STRIP_L);
      strip.scale.y = Math.max(0.001, L / STRIP_L); strip.visible = sk > 0.01;
      strip.material.map.repeat.set(1, Math.max(0.01, L / STRIP_L)); strip.material.map.offset.set(0, 1 - Math.max(0.01, L / STRIP_L));
      const fl = Math.max(0, sk * STRIP_L - 1.77); stripFloor.visible = fl > 0.01; stripFloor.scale.y = Math.max(0.001, fl / 4);
      stripFloor.material.map.repeat.set(1, Math.max(0.01, fl / STRIP_L)); stripFloor.material.map.offset.set(0, 1 - (1.77 + fl) / STRIP_L);
    }
    if (si === 14) {
      gus.scale.setScalar(GCS);
      const taping = t > wTaping - 0.4;
      const done = t > S[15].t0 - 1.2;
      // stands on the crate, side-on to the board; while taping hops down the board following the strip
      const hop = taping && !done ? Math.abs(Math.sin(t * 9)) * 0.08 : 0;
      gus.position.set(GC.x, GC.y + hop, GC.z);
      gus.rotation.y = Math.PI + (done ? prog(t, S[15].t0 - 1.2, 0.35) * (Math.PI / 2 - 0.4) : 0);
      tape.visible = taping && !done;
      if (!taping) { gus.rotation.z = Math.sin(t * 2.2) * 0.04; gusWings.forEach((w, j) => (w.rotation.x = (t > wCal - 0.2 && t < wCal + 0.6 ? 0.6 : 0.15) * w.userData.side)); }
      else foldWings();
      if (taping && !done) gus.rotation.x = Math.sin(t * 9) * 0.08;
    } else if (si === LAST) {
      const k = prog(t, T0(LAST) - 0.05, 0.5, ease.out);
      gus.position.set(GF.x, GF.y + Math.sin(k * Math.PI) * 0.6 + (k >= 0.97 ? Math.abs(Math.sin(t * 3.2)) * 0.02 : 0), GF.z + (1 - k) * 2.5);
      const aCam = lerp(-0.95, 0.95, clamp((t - T0(LAST)) / (END - T0(LAST))));
      gus.rotation.set(0, aCam - Math.PI / 2 - 0.5 + Math.sin(t * 2.0) * 0.06, 0);
      gus.userData.flap(t, k < 0.97); if (k >= 0.97) foldWings();
    }
  });

  // ---------------- camera ----------------
  const _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    // timeline HUD
    tl.visible = curSi === 12 || curSi === 13;
    if (tl.visible) {
      hudPlace(tl, cam, 0, 1.02); tl.quaternion.copy(cam.quaternion);
      const f = curSi === 12 ? prog(t, w1997 - 0.1, Math.max(0.8, w25 - w1997 + 0.6), ease.inOut) : 1;
      tlFill.scale.x = Math.max(0.001, (yr(2022) - X0) * f);
      const o = curSi === 13 ? prog(t, wSlip - 0.3, 1.1, ease.out) : 0;
      tlOver.scale.x = Math.max(0.001, (yr(2030) - yr(2022)) * o); tlOver.visible = o > 0.01;
      flag.position.set(lerp(yr(2022), yr(2030), o), 0, 0.004);
      kit.popScale(l1997, curSi === 12 ? popK(t, w1997 - 0.1, 0.3) : 1);
      kit.popScale(l25, curSi === 12 ? popK(t, w25 - 0.1, 0.3) : 1);
      kit.popScale(l2022, curSi === 12 ? popK(t, w25 + 0.3, 0.3) : 1);
      kit.popScale(l2030, curSi === 13 ? popK(t, w2030 - 0.1, 0.3) : 0);
    }
    _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
    const gb = S[15].t0 - 1.1;
    kit.popScale(bGus, curSi === 14 && t > gb ? popK(t, gb, 0.3) : 0);
    bGus.position.copy(gus.position).addScaledVector(_u, 1.25).addScaledVector(_r, 0.25);
    kit.popScale(bNext, curSi === LAST && t > T0(LAST) + 0.5 ? popK(t, T0(LAST) + 0.5, 0.3) : 0);
    if (curSi === LAST) {
      bNext.position.copy(gus.position).addScaledVector(_r, 0.6).addScaledVector(_u, 0.55);
      if (DEBUG_GUS) {
        const bc = new THREE.Vector3(0, 0.86, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const hd = new THREE.Vector3(0.68, 1.73, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const ft = new THREE.Vector3(0.05, 0, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const bb = new THREE.Box3().setFromObject(gus), xs = []; for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) xs.push(new THREE.Vector3(x, y, z).project(cam).x);
        console.error(`[gus] t=${t.toFixed(2)} width=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTopY=${((1 - hd.y) / 2 * 100).toFixed(1)}% feetY=${((1 - ft.y) / 2 * 100).toFixed(1)}%`);
      }
    }
  });
  const follow0 = dir.follow.bind(dir);
  dir.follow = (t0, fn, amt = 1) => follow0(t0, (t, u) => {
    const r = fn(t, u), d = Math.hypot(r.pos[0] - r.look[0], r.pos[1] - r.look[1], r.pos[2] - r.look[2]), A = 0.022 * Math.min(d, 60) * amt;
    return { pos: [r.pos[0] + Math.sin(t * 1.9) * A, r.pos[1] + Math.sin(t * 2.7 + 1) * A * 0.6, r.pos[2] + Math.cos(t * 1.6) * A], look: [r.look[0] + Math.sin(t * 2.3 + 2) * A * 0.8, r.look[1] + Math.cos(t * 2.9) * A * 0.5, r.look[2] + Math.sin(t * 1.4) * A * 0.8] };
  });
  const D = i => (S[i + 1] ? S[i + 1].t0 : END) - T0(i);
  // S0 hook: fast low flight between oak trunks, bursting out into the clearing toward the castle
  dir.follow(0, (t, u) => {
    const z = lerp(222, 62, ease.linear(u)), hx = HOOK(z)[0];
    const y = 2.0 + 7 * ease.inOut(clamp((u - 0.84) / 0.16)) + Math.sin(t * 4.3) * 0.15;
    return { pos: [hx + Math.sin(t * 2.1) * 0.5, y, z], look: [lerp(hx, -6, u) + Math.sin(t * 3.1) * 1.5, lerp(3, 12, ease.inOut(u)), z - 30] };
  });
  // S1: from the stacks of perfect blocks at the far quarry, rising and pulling back along the long road
  dir.follow(T0(1), (t, u) => ({ pos: seg([FX + 30, 3.2, -618], [FX + 34, 55, -470], ease.inOut(u)), look: seg([FX + 2, 3, -650], [FX - 6, 0, -170], ease.in(u)) }));
  // S2: low beside an ox cart crawling down the road
  const cartPos = (n, t) => { const q = along(ROAD, cartD(n, t) / RLEN); return q; };
  dir.follow(T0(2), (t, u) => { const q = cartPos(5, t), q2 = along(ROAD, (cartD(5, t) + 1) / RLEN); const fx = q2[0] - q[0], fz = q2[2] - q[2], fl = Math.hypot(fx, fz) || 1, f = [fx / fl, fz / fl], r = [-f[1], f[0]]; const back = lerp(-2.5, 4.5, u), side = lerp(5.5, 4.2, u); return { pos: [q[0] + f[0] * back + r[0] * side, lerp(1.5, 2.3, u), q[2] + f[1] * back + r[1] * side], look: [q[0] + f[0] * 1.5, 1.4, q[2] + f[1] * 1.5] }; });
  // S3: high descending sweep over the empty clearing as quarry, forest and pond appear
  dir.follow(T0(3), (t, u) => { const a = lerp(2.4, 1.2, ease.inOut(u)), R = lerp(150, 110, u); return { pos: [Math.sin(a) * R, lerp(140, 85, ease.inOut(u)), Math.cos(a) * R], look: [lerp(10, -10, u), 0, lerp(0, 10, u)] }; });
  // S4: close on the quarry face: picks swinging, a block splitting off, masons' chips flying
  dir.follow(T0(4), (t, u) => ({ pos: seg([QF - 9.5, 2.2, 4.5], [QF - 10.5, 1.9, -6.5], ease.inOut(u)), look: seg([QF - 1, 1.6, -3], [QF - 6, 1.3, -6], ease.inOut(u)) }));
  // S5: the lime kiln glowing and smoking, then down to the mortar pit
  dir.follow(T0(5), (t, u) => { const a = lerp(0.9, 0.1, u); return { pos: [KX + 4 + Math.sin(a) * 12, lerp(9, 3.2, ease.inOut(u)), KZ + 4 + Math.cos(a) * 12], look: seg([KX, 6, KZ], [MPX, 0.6, MPZ], ease.inOut(u)) }; });
  // S6: the oak topples, then the sawpit
  dir.follow(T0(6), (t, u) => ({ pos: seg([OX + 10, 3.5, OZ + 10], [SPX + 4, 3.2, SPZ + 7.5], ease.inOut(u)), look: seg([OX, 4, OZ], [SPX - 1, 2.6, SPZ], ease.inOut(u)) }));
  // S7: low angle by the great tower as the treadwheel crane assembles and the workers start walking
  dir.follow(T0(7), (t, u) => ({ pos: seg([WX - 7.5, 1.4, MZ_ + 9], [WX - 5.5, 2.4, MZ_ + 6.5], ease.inOut(u)), look: seg([WX + 2, 6, MZ_], [WX + 1.5, 3, MZ_], ease.inOut(u)) }));
  // S8: ride up alongside the rising block to the top of the tower
  dir.follow(T0(8), (t, u) => { const by = liftBlock.position.y; return { pos: [JIB_TIP - 6.5, by + 1.2, MZ_ + 8.5], look: [JIB_TIP + 0.5, by - 0.6, MZ_ - 1] }; });
  // S9: high top-down, plan lines draw and the walls rise
  dir.follow(T0(9), (t, u) => { const a = lerp(-0.4, 0.5, u); return { pos: [Math.sin(a) * 30, lerp(120, 95, u), Math.cos(a) * 30 + 10], look: [0, 0, 0] }; });
  // S10: lower orbit as towers, gatehouse and the great tower pop up
  dir.follow(T0(10), (t, u) => { const a = lerp(0.3, -0.7, u), R = lerp(78, 66, u); return { pos: [Math.sin(a) * R, lerp(38, 26, u), Math.cos(a) * R], look: [-4, 8, -4] }; });
  // S11: tracking past the workshops: forge, carpenters, rope walk
  dir.follow(T0(11), (t, u) => { const x = lerp(-31, 12, u); return { pos: [x, 2.6, WZ + 6.8], look: [x + 3, 1.3, WZ - 2] }; });
  // S12-S13: slow orbit of the busy site under the timeline
  dir.follow(T0(12), (t, u) => { const k = (t - T0(12)) / (D(12) + D(13)); const a = lerp(-0.9, 0.2, k), R = lerp(70, 60, k); return { pos: [Math.sin(a) * R, lerp(22, 30, k), Math.cos(a) * R], look: [-2, 4, -2] }; });
  // S14: Gus and the calendar board
  dir.follow(T0(14), (t, u) => ({ pos: seg([CB.x + 2.2, 1.9, CB.z + 4.6], [CB.x + 1.4, 1.5, CB.z + 3.7], ease.inOut(u)), look: seg([CB.x + 0.3, 1.5, CB.z], [CB.x + 0.4, 1.1, CB.z + 0.3], ease.inOut(u)) }), 0.5);
  // S15: visitors on the path, high rising sweep over the site
  dir.follow(T0(15), (t, u) => ({ pos: seg([-24, 2.2, 40], [-40, 30, 70], ease.inOut(u)), look: seg([-10, 1.5, 33], [-4, 6, 0], ease.inOut(u)) }));
  // TITLE: golden-hour orbit from the south-west
  dir.follow(T0(TITLE), (t, u) => { const a = lerp(-0.9, -0.35, u), R = lerp(80, 68, u); return { pos: [Math.sin(a) * R, lerp(16, 9, u), Math.cos(a) * R], look: [-4, 9, -4] }; });
  // LAST: Gus in the meadow, camera gliding alongside at a constant distance
  const gc = new THREE.Vector3(GF.x, GF.y + 0.86 * GS, GF.z);
  dir.follow(T0(LAST), (t, u) => {
    const a = lerp(-0.95, 0.95, u), d = 3.3;
    const pos = [gc.x + Math.sin(a) * d, gc.y + 0.15, gc.z + Math.cos(a) * d];
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.1, -0.62) };
  }, 0.75);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  tl.traverse(o => { if (o.material) o.material.depthTest = false; o.renderOrder = 11; });

  const wPunch = [wPower, wTrucks, wCranes, wFar, wDays, wQuarry, wForest, wPond, wHand, wKiln, wOak, wMotor, wWalk, wKilos, w1228, wRound, wGreat, w40, w1997, w25, w2030, wTaping, T0(TITLE) + 0.4];
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: wSplit + 0.5, type: 'thud' }, { t: wOak + 1.5, type: 'thud' }, { t: wTwist - 0.2, type: 'pop' }, { t: wGreat, type: 'thud' }, { t: w1997, type: 'pop' }, { t: w2030, type: 'pop' }, { t: wTaping, type: 'pop' }, { t: S[15].t0 - 1.1, type: 'pop' }, { t: T0(TITLE) + 0.4, type: 'ding' }, { t: T0(LAST) + 0.5, type: 'pop' });
  [0, 1, 2].forEach(i => sfx.push({ t: wRound - 0.2 + i * 0.15, type: 'thud' }));

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
