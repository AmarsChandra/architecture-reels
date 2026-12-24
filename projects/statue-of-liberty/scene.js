// Statue of Liberty — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, liveLabel, instRods, liberty, starFort, pedestal, oldShip, ferry, sailboat, SKIN_TOP } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const W = words || [];
  const at = (re, after = 0, dflt = null) => { const w = W.find(w => w.s >= after && re.test(w.w)); return w ? w.s : dflt; };
  const Y0 = 47;                                  // top of the pedestal = statue base

  // ---------------- world: harbour, Liberty Island, Manhattan ----------------
  kit.water(scene, [4000, 4000], [0, -0.8, 0]);
  const island = new THREE.Mesh(new THREE.CircleGeometry(1, 48), kit.mat(P.grass)); island.rotation.x = -Math.PI / 2; island.scale.set(125, 105, 1); island.position.set(0, 0.25, 10); island.receiveShadow = true; scene.add(island);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 2.2, 48, 1, true), kit.mat(0xb9b2a5)); wall.scale.set(125.5, 1, 105.5); wall.position.set(0, -0.6, 10); scene.add(wall);
  kit.plane(scene, [44, 12], 0xd9d4cb, [-60, 0.3, 112]);                                  // ferry pier
  starFort(scene, kit.mat(0xb8ad98));
  kit.plane(scene, [60, 60], 0xd8cdb6, [0, 7.05, 0]);
  const ped = pedestal(kit, scene);
  // paths, trees, visitors
  const rT = rng(5);
  for (let n = 0; n < 46; n++) { const a = rT() * Math.PI * 2, r = 56 + rT() * 50; const x = Math.sin(a) * r * 1.1, z = 10 + Math.cos(a) * r * 0.9; if ((x / 120) ** 2 + ((z - 10) / 100) ** 2 < 1) kit.tree(scene, [x, 0.25, z], 1.4 + rT() * 0.8); }
  const visitors = [], rV = rng(8);
  for (let n = 0; n < 70; n++) visitors.push({ p: kit.person(scene, [0, 0, 0]), r: 50 + rV() * 6, a: rV() * Math.PI * 2, v: (rV() < 0.5 ? -1 : 1) * (0.03 + rV() * 0.03), ph: rV() * 6 });
  on(t => visitors.forEach(v => { const a = v.a + v.v * t; v.p.position.set(Math.sin(a) * v.r, 0.25 + Math.abs(Math.sin(t * 8 + v.ph)) * 0.1, Math.cos(a) * v.r); }));
  // Manhattan across the water
  kit.plane(scene, [1400, 420], 0xd8d0bd, [-150, -0.2, -760]);
  kit.city(scene, [-560, -900, 260, -560], { seed: 21, minH: 20, maxH: 170, cell: 30, fill: 0.85 });
  kit.plane(scene, [500, 1400], 0x9ccf7a, [-900, -0.2, 0]);                              // New Jersey shore
  kit.city(scene, [-1100, -500, -700, 400], { seed: 22, minH: 6, maxH: 40, cell: 30, fill: 0.5 });

  // choppy water: instanced chop over the harbour (detail for low fly-overs)
  const chopPts = [], rC = rng(31);
  for (let x = -440; x < 330; x += 5.2) for (let z = -260; z < 420; z += 5.2) {
    const px = x + rC() * 3, pz = z + rC() * 3;
    if ((px / 128) ** 2 + ((pz - 10) / 108) ** 2 < 1) continue;
    const far = Math.hypot(px, pz) > 330 && Math.hypot(px + 150, pz - 170) > 200;
    if (far && rC() < 0.6) continue;
    chopPts.push([px, pz, rC() * 6.28, 1.4 + rC() * 1.6]);
  }
  const chop = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.05 }), chopPts.length);
  const cc = new THREE.Color(), cols = [0x4d93b8, 0x5aa3c6, 0x87c3de, 0xeaf6fb];
  chopPts.forEach((p, i) => chop.setColorAt(i, cc.setHex(cols[i % 7 === 0 ? 3 : i % 3])));
  chop.receiveShadow = true; chop.frustumCulled = false; scene.add(chop);
  const dm = new THREE.Object3D();
  on(t => { chopPts.forEach((p, i) => { dm.position.set(p[0], -0.75 + 0.28 * Math.sin(t * 2.2 + p[2]), p[1]); dm.rotation.set(0, p[2] + t * 0.3, 0); dm.scale.set(p[3], 0.32, p[3] * 0.7); dm.updateMatrix(); chop.setMatrixAt(i, dm.matrix); }); chop.instanceMatrix.needsUpdate = true; });

  // boats along the hook flight path + ferries around the island
  const boats = [];
  const path0 = V3(-250, 0, 235), path1 = V3(-62, 0, 92), pdir = path1.clone().sub(path0).normalize(), pside = V3(-pdir.z, 0, pdir.x);
  [[0.08, 10, 's'], [0.2, -16, 'f'], [0.33, 10, 's'], [0.45, -10, 's'], [0.56, 17, 'f'], [0.68, -9, 's'], [0.8, 11, 's'], [0.9, -18, 'f']].forEach(([f, off, kind], n) => {
    const g = kind === 'f' ? ferry(kit, scene, [0xffffff, 0xf2b632, 0xe86a5c][n % 3]) : sailboat(kit, scene, [0xffffff, 0x4f8fd6, 0xe86a5c, 0xf2c14e][n % 4]);
    const base = path0.clone().lerp(path1, f).addScaledVector(pside, off);
    const hd = n % 2 ? pdir.clone() : pdir.clone().negate();
    boats.push({ g, base, hd, v: kind === 'f' ? 5 : 3, ph: n });
  });
  [[-150, 40, 1], [140, 120, -1], [180, -60, 1], [-170, -80, -1]].forEach(([x, z, s], n) => boats.push({ g: ferry(kit, scene, n % 2 ? 0xffffff : 0xf2b632), base: V3(x, 0, z), hd: V3(s, 0, 0), v: 6, ph: n + 9 }));
  on(t => boats.forEach(b => { const p = b.base.clone().addScaledVector(b.hd, b.v * (t - 2)); b.g.position.set(p.x, Math.sin(t * 1.7 + b.ph) * 0.2, p.z); b.g.rotation.y = Math.atan2(-b.hd.z, b.hd.x); b.g.rotation.x = Math.sin(t * 1.3 + b.ph) * 0.04; }));
  // buoys
  for (let n = 0; n < 7; n++) { const p = path0.clone().lerp(path1, 0.12 + n * 0.12).addScaledVector(pside, n % 2 ? 5 : -5); kit.box(scene, [1, 2.4, 1], n % 2 ? 0xe8402f : 0x3f9b5a, [p.x, -0.6, p.z]); }
  // gulls
  const gulls = [], rG = rng(77), gm = kit.mat(0xf8f8f6);
  for (let n = 0; n < 26; n++) {
    const g = new THREE.Group(); scene.add(g);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 0.3), gm); g.add(b);
    const wl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 1.3), gm); wl.geometry.translate(0, 0, 0.65); const wr = wl.clone(); wr.rotation.y = Math.PI;
    g.add(wl, wr); g.scale.setScalar(1.6);
    const c = n < 14 ? path0.clone().lerp(path1, rG()).addScaledVector(pside, (rG() - 0.5) * 30) : V3((rG() - 0.5) * 60, 0, (rG() - 0.5) * 60);
    gulls.push({ g, wl, wr, c, y: n < 14 ? 4 + rG() * 8 : 55 + rG() * 40, r: 6 + rG() * 10, ph: rG() * 6, w: 0.6 + rG() * 0.4 });
  }
  on(t => gulls.forEach(q => { const a = q.ph + t * q.w; q.g.position.set(q.c.x + Math.sin(a) * q.r, q.y + Math.sin(t * 2 + q.ph), q.c.z + Math.cos(a) * q.r); q.g.rotation.y = a + Math.PI; const f = Math.sin(t * 12 + q.ph) * 0.6; q.wl.rotation.x = f; q.wr.rotation.x = -f; }));

  // ---------------- the statue ----------------
  const root = new THREE.Group(); root.position.y = Y0; scene.add(root);
  const L = liberty(kit, root);
  const COP = new THREE.Color(0xc8753f), GREEN = new THREE.Color(0x5fae92);
  const pieces = [...L.panels, ...L.parts], NP = pieces.length, rP = rng(1886);
  pieces.forEach((p, n) => { p.n = n; p.r1 = rP(); p.r2 = rP(); p.r3 = rP(); p.isPart = n >= L.panels.length; });
  // ghost (hook) and stone version (naive statue)
  const ghostRoot = new THREE.Group(); ghostRoot.position.y = Y0; scene.add(ghostRoot);
  const ghost = liberty(kit, ghostRoot, { stone: 0xc8753f });
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0xd98a50, transparent: true, opacity: 0.55, roughness: 0.6, depthWrite: false });
  ghostRoot.traverse(o => { if (o.isMesh) { o.material = ghostMat; o.castShadow = false; } });
  const stoneRoot = new THREE.Group(); stoneRoot.position.y = Y0; scene.add(stoneRoot);
  liberty(kit, stoneRoot, { stone: 0x9d988f });
  // height line + counter (hook)
  const hRod = kit.rod(scene, [15, Y0, 12], [15, Y0 + 46, 12], 0.8, 0, { material: kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4 }) });
  const hCount = liveLabel(scene, [15, Y0 + 50, 12], 13, { maxChars: 7 }); hCount.visible = false;

  // Eiffel's pylon: four posts + bracing (instanced)
  const ironMat = kit.mat(0x3d4248, { roughness: 0.7, metalness: 0.3, unique: true });
  const pylon = new THREE.Group(); root.add(pylon);
  const PX = 1.7, PZ = 1.3, PH = 29;
  const posts = [[-PX, -PZ], [PX, -PZ], [PX, PZ], [-PX, PZ]].map(([x, z]) => kit.box(pylon, [0.5, PH, 0.5], 0, [x, 0, z], { material: ironMat }));
  const brace = [];
  for (let y = 0; y < PH - 0.1; y += 2.4) {
    const y1 = Math.min(PH, y + 2.4);
    for (let k = 0; k < 4; k++) {
      const a = [[-PX, -PZ], [PX, -PZ], [PX, PZ], [-PX, PZ]][k], b = [[-PX, -PZ], [PX, -PZ], [PX, PZ], [-PX, PZ]][(k + 1) % 4];
      brace.push({ a: [a[0], y1, a[1]], b: [b[0], y1, b[1]], y: y1 }, { a: [a[0], y, a[1]], b: [b[0], y1, b[1]], y: y1 }, { a: [b[0], y, b[1]], b: [a[0], y1, a[1]], y: y1 });
    }
  }
  // arm truss along the raised arm
  const sh = V3(-3.0, 27.0, 0.2), dA = V3(-0.24, 1, 0.07).normalize();
  for (const [ox, oz] of [[-0.4, -0.4], [0.4, -0.4], [0.4, 0.4], [-0.4, 0.4]]) brace.push({ a: [ox, PH, oz], b: [sh.x + dA.x * 14 + ox, sh.y + dA.y * 14, sh.z + dA.z * 14 + oz], y: PH + 3 });
  const braceM = instRods(pylon, ironMat, brace.length, 0.12);
  // armature bars (secondary frame): pylon -> skin, as two rods so they can flex like springs
  const barPanels = L.panels.filter(p => p.ring >= 1 && (p.ring + p.sector) % 2 === 0);
  const barMat = kit.mat(0x4a4f55, { roughness: 0.6, metalness: 0.3, unique: true });
  const bars = instRods(root, barMat, barPanels.length * 2, 0.11);
  const saddles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.5, 0.35), kit.mat(0xd08a55, { emissive: 0xffa060, emissiveIntensity: 0.3 }), barPanels.length); saddles.frustumCulled = false; root.add(saddles);
  barPanels.forEach(p => { const yy = clamp(p.y, 0.5, PH); p.anchor = V3(Math.sign(p.home.x || 1) * PX, yy, Math.sign(p.home.z || 1) * PZ); p.inner = p.home.clone().addScaledVector(p.normal, -0.35); });

  // wind streaks
  const streakN = 320, rS = rng(12);
  const streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }), streakN); streaks.frustumCulled = false; scene.add(streaks);
  const streakP = Array.from({ length: streakN }, () => [rS() * 200, Y0 - 25 + rS() * 75, -50 + rS() * 100, 8 + rS() * 10]);

  // naive beat: pedestal cracks + labels
  const cracks = new THREE.Group(); scene.add(cracks);
  const crackMat = kit.mat(0x2b2622);
  const crackSegs = [];
  for (const [u0, face] of [[-5, 'z'], [3, 'z'], [-2, 'x'], [5, 'x']]) {
    let u = u0, y = 39.5;
    for (let k = 0; k < 7; k++) {
      const du = (k % 2 ? 1 : -1) * 0.9, dy = 2.3;
      const A = face === 'z' ? [u, y, 10.65] : [10.65, y, u], B = face === 'z' ? [u + du, y - dy, 10.65] : [10.65, y - dy, u + du];
      crackSegs.push(kit.rod(cracks, A, B, 0.22, 0, { material: crackMat }));
      u += du; y -= dy;
    }
  }
  const lblHeavy = kit.label(scene, 'TOO HEAVY', [4, 52, 16], 4.2, { color: '#ffdd55' });
  const lblCost = kit.label(scene, 'TOO COSTLY', [4, 43, 16], 4.2, { color: '#ffdd55' });
  [lblHeavy, lblCost].forEach(o => (o.visible = false));

  // ---------------- Paris workshop (S4) ----------------
  const WX = 1400, shop = new THREE.Group(); shop.position.set(WX, 0, 0); scene.add(shop);
  kit.plane(shop, [420, 420], 0xd8d0bd, [0, 0.05, 0]);
  kit.city(shop, [-180, -190, 180, -40], { seed: 41, minH: 14, maxH: 26, cell: 22, fill: 0.9 });
  kit.box(shop, [70, 0.3, 34], 0xb79a74, [0, 0.05, 0]);                              // wooden floor
  kit.box(shop, [70, 16, 1], 0xe6dccb, [0, 0, -17]);                                 // back wall
  for (let x = -30; x <= 30; x += 10) kit.box(shop, [6, 7, 1.2], 0x7fa6c4, [x, 5, -16.8]);
  for (let x = -35; x <= 35; x += 10) kit.box(shop, [1, 16, 1], 0x8b6f4e, [x, 0, -16]);
  // giant plaster head and hand (full-size models)
  const plaster = kit.mat(0xf2eee6);
  const pHead = new THREE.Mesh(new THREE.SphereGeometry(4, 14, 10), plaster); pHead.scale.set(0.92, 1.12, 0.98); pHead.position.set(-22, 5.5, -9); pHead.castShadow = true; shop.add(pHead);
  for (let k = 0; k < 7; k++) { const a = (-0.62 + k * 0.207) * Math.PI; const r = new THREE.Mesh(new THREE.ConeGeometry(0.6, 6, 4), plaster); const d = V3(Math.sin(a) * 0.8, 0.6, Math.cos(a) * 0.8).normalize(); r.quaternion.setFromUnitVectors(V3(0, 1, 0), d); r.position.set(-22 + Math.sin(a) * 3.6, 10, -9 + Math.cos(a) * 3.6).addScaledVector(d, 3); r.castShadow = true; shop.add(r); }
  kit.box(shop, [9, 1.5, 9], 0x8b6f4e, [-22, 0, -9]);
  const stations = [], workers = [];
  for (let n = 0; n < 5; n++) {
    const sx = -12 + n * 8.5, sz = n % 2 ? 1 : 4;
    const mold = kit.box(shop, [4.6, 0.7, 3.2], 0x8b5e3c, [sx, 0.2, sz]);
    const hump = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 4.4, 10, 1, false, 0, Math.PI), kit.mat(0x8b5e3c)); hump.rotation.z = Math.PI / 2; hump.scale.set(1, 1, 0.5); hump.position.set(sx, 0.9, sz); shop.add(hump);
    const sheet = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 4.2, 10, 1, true, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0xd2814a, roughness: 0.35, metalness: 0.55, side: THREE.DoubleSide })); sheet.rotation.z = Math.PI / 2; sheet.scale.set(1, 1, 0.52); sheet.position.set(sx, 0.92, sz); sheet.castShadow = true; shop.add(sheet);
    stations.push({ sheet, ph: n * 1.3 });
    for (const s of [-1, 1]) {
      const w = kit.person(shop, [sx + s * 1.3, 0.2, sz + 2.4], 1.15); w.rotation.y = Math.PI;
      const hp = new THREE.Group(); hp.position.set(0, 1.3, 0.25); w.add(hp);
      kit.box(hp, [0.16, 0.16, 1.5], 0xb07a45, [0, 0, 0.75]); kit.box(hp, [0.8, 0.45, 0.45], 0xa9b0b7, [0, -0.2, 1.5]);
      workers.push({ hp, ph: n * 0.9 + (s > 0 ? 1.6 : 0), w });
    }
  }
  const lblShop = kit.label(shop, 'HAMMERED BY HAND', [0, 5.5, 4], 2.2); lblShop.visible = false;
  on(t => {
    workers.forEach(k => { const c = Math.abs(Math.sin(t * 7 + k.ph)); k.hp.rotation.x = -1.3 + 1.9 * c; k.w.position.y = 0.2 + 0.05 * c; });
    stations.forEach(s => { s.sheet.scale.y = 1 + 0.08 * Math.max(0, Math.sin(t * 14 + s.ph)); });
  });

  // ---------------- macro rig: copper skin, saddle, iron bar (S18) ----------------
  const MX = -1400, rig = new THREE.Group(); rig.position.set(MX, 0, 0); scene.add(rig);
  kit.plane(rig, [200, 200], 0x2f2a26, [0, 0.05, 0]);
  const skinW = new THREE.Mesh(new THREE.CylinderGeometry(30, 30, 22, 40, 1, true, -0.5, 1.0), new THREE.MeshStandardMaterial({ color: 0xa8603a, roughness: 0.55, metalness: 0.3, side: THREE.DoubleSide }));
  skinW.position.set(0, 11, 26); skinW.rotation.y = Math.PI; rig.add(skinW); skinW.receiveShadow = true;
  for (let x = -12; x <= 12; x += 1.5) for (let y = 1; y <= 20; y += 1.5) { const zz = 26 - Math.sqrt(900 - x * x) + 0.1; const rv = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 4), kit.mat(0x6a3c22)); rv.position.set(x, y, -zz + 52 - 26); rig.add(rv); }
  // the skin's inner face is at z ≈ -4 near x = 0; saddle + bar come toward +z
  const saddleM = kit.mat(0xd08a55, { metalness: 0.4, roughness: 0.4 });
  const sad = new THREE.Group(); sad.position.set(0, 6, -3.8); rig.add(sad);
  kit.box(sad, [3.2, 0.5, 0.4], 0, [0, -1.0, 0.2], { material: saddleM, center: true });
  kit.box(sad, [0.5, 2.0, 1.6], 0, [-1.35, 0, 0.9], { material: saddleM, center: true });
  kit.box(sad, [0.5, 2.0, 1.6], 0, [1.35, 0, 0.9], { material: saddleM, center: true });
  const rigBarMat = kit.mat(0x4a4f55, { unique: true, roughness: 0.6, metalness: 0.3 });
  const rigBar = kit.box(rig, [2.0, 1.2, 14], 0, [0, 5.9, 4.5], { material: rigBarMat, center: true });
  kit.box(rig, [1.6, 12, 1.6], 0x3d4248, [0, 0, 12]);
  for (const x of [-7, 0, 7]) for (const y of [2.2, 6, 9.8]) {
    if (x === 0 && y === 6) continue;
    kit.box(rig, [2.2, 1.6, 0.8], 0, [x, y, -3.4], { material: saddleM, center: true });
    kit.box(rig, [1.0, 0.7, 9], 0x4a4f55, [x, y, 1.2], { center: true });
  }
  const pad = kit.box(rig, [2.3, 0.25, 4.5], 0xf4f1ea, [0, 5.2, 0], { center: true, unique: true });
  const sparks = [], rK = rng(3), sparkMat = kit.mat(0xffe27a, { emissive: 0xffb020, emissiveIntensity: 1.6 });
  for (let n = 0; n < 34; n++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), sparkMat); rig.add(s); sparks.push({ s, a: rK() * 6.28, v: 2 + rK() * 4, ph: rK() }); }
  const lblRig = liveLabel(rig, [0, 9.6, -1], 2.0, { maxChars: 11 }); lblRig.visible = false;

  // ---------------- ship + crates (S15-S17) ----------------
  const ship = oldShip(kit, scene); const shipG = ship.group; shipG.position.set(-10, 0, 140);
  const crateCells = [];
  for (let l = 0; l < 4; l++) for (let ix = 0; ix < 16; ix++) for (let iz = 0; iz < 5; iz++) {
    const x = -27 + ix * 2.5; if ([-30, 12, 28].some(m => Math.abs(x - m) < 1.6) || (x > -12 && x < -4)) continue;
    crateCells.push([x, 2.8 + l * 2.0, -5 + iz * 2.5]);
  }
  const NCR = Math.min(214, crateCells.length);
  const crates = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, 1.9, 2.3), kit.mat(0xb98a55), NCR); crates.castShadow = true; crates.frustumCulled = false; shipG.add(crates);
  const crateMx = new THREE.Object3D();
  // torch crate (Gus' hiding place)
  const tc = new THREE.Group(); tc.position.set(32, 2.8, 0); shipG.add(tc);
  kit.box(tc, [3.6, 3.2, 3.6], 0xc49563, [0, 0, 0]);
  for (const y of [0.4, 2.6]) kit.box(tc, [3.7, 0.3, 3.7], 0x8b5e3c, [0, y, 0]);
  const lid = new THREE.Group(); lid.position.set(-1.8, 3.2, 0); tc.add(lid);
  kit.box(lid, [3.8, 0.35, 3.8], 0x8b5e3c, [1.8, 0, 0]);
  const tcFlame = new THREE.Mesh(new THREE.ConeGeometry(0.8, 2.2, 7), L.flameMat); tcFlame.position.set(0.4, 4.2, -1.0); tcFlame.rotation.z = -0.3; tc.add(tcFlame);
  const lbl350 = kit.label(scene, '350 PIECES', [0, Y0 + 54, 0], 7); lbl350.visible = false;
  const lbl214 = kit.label(shipG, '214 CRATES', [-6, 22, 0], 5); lbl214.visible = false;
  const shipStart = T0(16) + 3.0;
  const shipX = t => -10 + (t < shipStart ? 0 : 3 * Math.pow(t - shipStart, 1.5) + 4 * (t - shipStart));

  // ---------------- labels ----------------
  const lblCount = liveLabel(scene, [14, Y0 + 40, 10], 4.5, { maxChars: 11 }); lblCount.visible = false;
  const lblMM = kit.label(scene, '≈ 2.4 mm THICK', [14, Y0 + 30, 10], 3.6, { color: '#ffdd55' }); lblMM.visible = false;
  const lblEiffel = kit.label(scene, 'GUSTAVE EIFFEL', [-14, Y0 + 44, 12], 4.2); lblEiffel.visible = false;
  const lblPosts = kit.label(scene, '4 IRON POSTS', [3, Y0 + 18, 3], 2.0); lblPosts.visible = false;
  const lbl90 = kit.label(scene, '90+ FEET', [3, Y0 + 34, 3], 2.4, { color: '#ffdd55' }); lbl90.visible = false;
  const lblClimate = liveLabel(scene, [0, Y0 + 50, 6], 6, { maxChars: 6 }); lblClimate.visible = false;
  const lblRip = kit.label(scene, 'RIIIP!', [10, Y0 + 24, 12], 3.4, { color: '#ff4a2e', stroke: '#ffffff' }); lblRip.visible = false;
  const lblSaddle = kit.label(scene, '1,500 SADDLES', [0, Y0 + 38, 0], 3.6, { color: '#ffdd55' }); lblSaddle.visible = false;
  const lblSpring = kit.label(scene, 'FLEXIBLE', [0, Y0 + 31, 0], 3.6); lblSpring.visible = false;
  const lblGale = liveLabel(scene, [0, Y0 + 56, 6], 8, { maxChars: 12 }); lblGale.visible = false;
  const lblPatina = kit.label(scene, 'PATINA', [12, Y0 + 52, 8], 6, { color: '#9ff0cf' }); lblPatina.visible = false;
  const hud = new THREE.Group(); scene.add(hud);                                   // title card rides in front of the camera
  const title = kit.label(hud, 'STATUE OF LIBERTY', [0, 6.0, 0], 2.0); title.visible = false;
  const sub = kit.label(hud, 'New York · 1886', [0, 2.55, 0], 0.9); sub.visible = false;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const ugh = kit.bubble(shipG, 'Ugh…', [33, 8.4, 0], 2.4); ugh.visible = false;
  const tw = L.torchTip.clone().add(V3(0, Y0, 0));                                  // torch balcony (world)
  const nextB = kit.bubble(scene, 'Next?', [tw.x + 1.2, tw.y + 3.2, tw.z + 1.6], 1.6); nextB.visible = false;

  // ---------------- helpers ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const setSkinOpacity = o => L.mats.forEach(m => { m.transparent = o < 0.999; m.opacity = o; m.depthWrite = o > 0.6; });
  const tmp = V3(0, 0, 0);
  const wGust = at(/^wind/i, T0(10), T0(10) + 3.2), wSummer = at(/summer/i, T0(10), T0(10) + 1.0), wWinter = at(/winter/i, T0(10), T0(10) + 2.0);
  const w300 = at(/^300|hundred/i, T0(5), T0(5) + 1.0), wPenny = at(/penn/i, T0(5), T0(5) + 3.0);
  const w90 = at(/^90|ninety/i, T0(9), T0(9) + 1.6), wSad = at(/saddle/i, T0(13), T0(13) + 3.8), w1500 = at(/^1|fifteen/i, T0(13) + 2, T0(13) + 3.2);
  const w50 = at(/^50|fifty/i, T0(14), T0(14) + 0.6), w3 = at(/^3$|three/i, T0(14) + 1, T0(14) + 2.4), w350 = at(/^350|three/i, T0(16), T0(16) + 1.2), w214 = at(/^214|two/i, T0(16) + 1.5, T0(16) + 2.8);
  const wHeavy = at(/heavy/i, T0(3), T0(3) + 1.6), wCost = at(/expens/i, T0(3), T0(3) + 2.6), wEiffel = at(/eiffel/i, T0(8), T0(8) + 2.2);
  const wSlip = at(/slip/i, T0(18), T0(18) + 3.0);

  // ---------------- timeline ----------------
  on(t => {
    const inShop = t >= T0(4) && t < T0(5), inRig = t >= T0(18) && t < T0(19);
    focusSun(inShop ? WX : inRig ? MX : 0, 0);
    setGolden(prog(t, T0(20) - 0.3, 1.6));

    // hook: ghost giant + height counter
    const rise = prog(t, 1.7, 2.2, ease.out);
    ghostRoot.visible = t < T0(1) && rise > 0; ghostRoot.scale.y = Math.max(0.001, rise);
    kit.growRod(hRod, t < T0(1) ? rise : 0);
    hCount.visible = t >= 1.7 && t < T0(1); hCount.position.y = Y0 + 46 * rise + 8; hCount.userData.set(`${Math.round(151 * rise)} FT`);
    // naive stone statue
    const sr = prog(t, T0(1) + 0.3, 1.4, ease.out);
    stoneRoot.visible = t >= T0(1) && t < T0(4); stoneRoot.scale.y = Math.max(0.001, sr);
    const shake = t >= T0(2) && t < T0(4) ? Math.sin(t * 45) * 0.25 * (0.4 + 0.6 * prog(t, T0(3), 1.5)) : 0;
    ped.position.x = shake; stoneRoot.position.x = shake * 1.5;
    cracks.visible = t >= T0(2) + 0.2 && t < T0(4);
    crackSegs.forEach((c, n) => kit.growRod(c, cracks.visible ? clamp(prog(t, T0(2) + 0.2, D(2) + D(3) * 0.6, ease.out) * 7 - (n % 7)) : 0));
    vis(lblHeavy, t, wHeavy, T0(4)); if (lblHeavy.visible) pop(lblHeavy, t, wHeavy);
    vis(lblCost, t, wCost, T0(4)); if (lblCost.visible) pop(lblCost, t, wCost);
    lblShop.visible = inShop && t > T0(4) + 0.5; if (lblShop.visible) pop(lblShop, t, T0(4) + 0.5);

    // ---- copper skin pieces ----
    const skinOn = t >= T0(5) && !(t >= T0(16) + 2.6 && t < T0(19));
    const slump = prog(t, T0(6) + 0.25, 1.1, ease.in) * (1 - prog(t, T0(7), 0.6, ease.out));
    const breathe = t >= T0(10) && t < T0(11) ? prog(t, T0(10), 0.4) : 0;
    const tear = t >= T0(11) && t < T0(12) ? prog(t, T0(11) + 0.2, 0.8, ease.out) : 0;
    const expl = t >= T0(15) && t < T0(19) ? prog(t, T0(15), 0.8, ease.out) : 0;
    pieces.forEach(p => {
      const m = p.mesh;
      if (!skinOn) { m.visible = false; return; }
      m.visible = true;
      tmp.copy(p.home); m.rotation.set(0, 0, 0);
      // fly in (S5)
      const d0 = T0(5) + 0.15 + (p.isPart ? 0.72 + (p.n - L.panels.length) * 0.08 : (p.n / L.panels.length) * 0.7) * D(5);
      const k = prog(t, d0, 0.55, ease.out);
      if (k < 1) {
        tmp.addScaledVector(p.normal, (1 - k) * 26).add(V3(0, (1 - k) * (14 + p.r1 * 10), 0));
        m.rotation.set((1 - k) * 2.5 * p.r2, (1 - k) * 3 * p.r3, 0);
        m.visible = k > 0.001;
        if (m.visible && k < 0.02) m.visible = false;
      }
      // slump (S6)
      if (slump > 0) {
        const h = p.y / SKIN_TOP;
        tmp.y -= slump * Math.pow(h, 1.3) * 13;
        tmp.addScaledVector(p.normal, slump * 2.8 * Math.sin(Math.PI * Math.min(1, h * 1.2)));
        m.rotation.x += slump * (p.r1 - 0.5) * 0.8; m.rotation.z += slump * (p.r2 - 0.5) * 0.8;
      }
      // thermal breathing + wind (S10)
      if (breathe > 0) tmp.addScaledVector(p.normal, breathe * 0.45 * Math.sin(t * 7 + p.y * 0.4 + p.r1));
      // rigid frame tears skin (S11)
      if (tear > 0 && p.r1 < 0.45 && !p.isPart) {
        tmp.addScaledVector(p.normal, tear * (1.5 + p.r2 * 3)).add(V3(0, -tear * p.r3 * 2, 0));
        m.rotation.x += tear * (p.r3 - 0.5) * 1.6 + Math.sin(t * 30 + p.n) * 0.05; m.rotation.y += tear * (p.r1 - 0.2);
      }
      // explode + crate (S15-S16)
      if (expl > 0) {
        tmp.addScaledVector(p.normal, expl * (3 + p.r1 * 4)).add(V3(0, expl * Math.sin(t * 2 + p.n) * 0.4, 0));
        const fk = prog(t, T0(16) + 0.5 + p.r1 * 1.6, 0.7, ease.in);
        if (fk > 0) {
          const dst = V3(shipX(t) - 20 + p.r2 * 40, 4 - Y0, 140 + (p.r3 - 0.5) * 8);
          tmp.lerp(dst, fk); tmp.y += Math.sin(fk * Math.PI) * 12;
          m.scale.setScalar(Math.max(0.01, 1 - fk));
          if (fk >= 1) m.visible = false;
        } else m.scale.setScalar(1);
      } else m.scale.setScalar(1);
      m.position.copy(tmp);
      // patina (S19+)
      const pk = prog(t, T0(19) + 0.6 + (p.y / 44) * 3.2 + p.r1 * 0.9, 0.9, ease.inOut);
      const col = COP.clone().lerp(GREEN, pk);
      if (p.isPart) { if (p.n === L.panels.length) L.mats[L.mats.length - 1].color.copy(col); }   // shared part material follows the head
      else m.material.color.copy(col);
    });
    L.flame.visible = skinOn;
    lblCount.visible = t >= T0(5) + 0.2 && t < T0(6); lblCount.userData.set(`${Math.round(300 * clamp((t - T0(5) - 0.15) / (0.7 * D(5))))} SHEETS`);
    if (lblCount.visible) pop(lblCount, t, T0(5) + 0.2);
    vis(lblMM, t, wPenny, T0(6)); if (lblMM.visible) pop(lblMM, t, wPenny);

    // x-ray of the skin
    const xr = Math.max(t >= T0(7) && t < T0(10) ? prog(t, T0(7) + 0.1, 0.5) * (1 - prog(t, T0(10) - 0.2, 0.3)) : 0,
      t >= T0(12) && t < T0(14) ? prog(t, T0(12), 0.4) * (1 - prog(t, T0(14) - 0.2, 0.3)) : 0);
    setSkinOpacity(1 - 0.78 * xr);

    // pylon grows (S8), visible whenever x-rayed or the skin is open
    const py = prog(t, T0(8) + 0.4, 2.2, ease.inOut);
    pylon.visible = t >= T0(8) && skinOn;
    posts.forEach(b => { b.scale.y = Math.max(0.001, py); b.position.y = PH * py / 2; });
    brace.forEach((b, i) => { if (b.y <= PH * py + 0.01 && pylon.visible) braceM.userData.set(i, b.a, b.b, 0.12); else braceM.userData.hide(i); });
    braceM.instanceMatrix.needsUpdate = true;
    vis(lblEiffel, t, wEiffel, T0(9)); if (lblEiffel.visible) pop(lblEiffel, t, wEiffel);
    if (t >= T0(9) && t < T0(10)) { const ly = Y0 + 9 + 21 * ease.cruise(clamp((t - T0(9)) / (T0(10) - T0(9)))); lblPosts.position.set(3, ly + 3.2, 3); lbl90.position.set(3, ly - 1.8, 3); }
    vis(lblPosts, t, T0(9) + 0.3, T0(10)); if (lblPosts.visible) pop(lblPosts, t, T0(9) + 0.3);
    vis(lbl90, t, w90, T0(10)); if (lbl90.visible) pop(lbl90, t, w90);

    // armature bars: rigid red (S11), springy iron + saddles (S12+)
    const rigid = t >= T0(11) && t < T0(12);
    const springOn = t >= T0(12) && skinOn && t < T0(15) + 0.4;
    barMat.color.setHex(rigid ? 0xe8402f : 0x4a4f55); barMat.emissive.setHex(rigid ? 0x801010 : 0x000000);
    const grow = rigid ? 1 : prog(t, T0(13) - 0.3, 1.6, ease.out);
    barPanels.forEach((p, i) => {
      if (!(rigid || springOn) || p.mesh.visible === false) { bars.userData.hide(2 * i); bars.userData.hide(2 * i + 1); return; }
      const g = clamp(grow * 1.5 - (p.y / SKIN_TOP) * 0.5);
      const end = p.anchor.clone().lerp(p.mesh.position.clone().addScaledVector(p.normal, -0.35), g);
      const mid = p.anchor.clone().lerp(end, 0.5);
      if (!rigid) mid.addScaledVector(V3(0, 1, 0), Math.sin(t * 9 + p.r1 * 6) * 0.45 * (1 + 2 * prog(t, T0(14), 0.5) * (1 - prog(t, T0(15), 0.4))));
      if (g < 0.01) { bars.userData.hide(2 * i); bars.userData.hide(2 * i + 1); return; }
      bars.userData.set(2 * i, p.anchor.toArray(), mid.toArray(), 0.11); bars.userData.set(2 * i + 1, mid.toArray(), end.toArray(), 0.11);
      const sk = rigid ? 0 : prog(t, (wSad ?? T0(13) + 2) - 0.6 + p.r2 * 0.8, 0.3, ease.back);
      dm.position.copy(p.mesh.position).addScaledVector(p.normal, -0.25); dm.lookAt(dm.position.clone().add(p.normal)); dm.scale.setScalar(Math.max(0.001, sk)); dm.updateMatrix(); saddles.setMatrixAt(i, dm.matrix);
    });
    if (!(rigid || springOn)) barPanels.forEach((p, i) => { dm.scale.setScalar(0); dm.updateMatrix(); saddles.setMatrixAt(i, dm.matrix); });
    bars.instanceMatrix.needsUpdate = true; saddles.instanceMatrix.needsUpdate = true;
    vis(lblRip, t, T0(11) + 0.5, T0(12)); if (lblRip.visible) pop(lblRip, t, T0(11) + 0.5);
    vis(lblSpring, t, T0(13) + 0.6, T0(14)); if (lblSpring.visible) pop(lblSpring, t, T0(13) + 0.6);
    vis(lblSaddle, t, w1500 ?? wSad, T0(14)); if (lblSaddle.visible) pop(lblSaddle, t, w1500 ?? wSad);

    // climate / wind labels (S10)
    lblClimate.visible = t >= wSummer && t < T0(11);
    lblClimate.userData.set(t < wWinter ? 'HEAT' : t < wGust ? 'COLD' : 'WIND');
    if (lblClimate.visible) { const t0 = t < wWinter ? wSummer : t < wGust ? wWinter : wGust; pop(lblClimate, t, t0, 0.35); }

    // sway in the gale (S14)
    const gale = t >= T0(14) && t < T0(15) ? prog(t, T0(14), 0.6) * (1 - prog(t, T0(15) - 0.4, 0.4)) : 0;
    root.rotation.z = gale * 0.03 * Math.sin(t * 3.4); root.rotation.x = gale * 0.012 * Math.sin(t * 2.3);
    lblGale.visible = t >= w50 && t < T0(15);
    lblGale.userData.set(t < w3 ? '50 MPH GALE' : 'SWAY ≈ 3 IN'); if (lblGale.visible) pop(lblGale, t, t < w3 ? w50 : w3, 0.35);
    // wind streaks during S10 and S14
    const windOn = (t >= T0(10) && t < T0(11)) || (t >= T0(14) && t < T0(15));
    streakP.forEach((s, i) => { if (!windOn) { dm.scale.setScalar(0); } else { const x = -100 + ((s[0] + t * 70) % 200); dm.position.set(x, s[1], s[2]); dm.rotation.set(0, 0, 0); dm.scale.set(s[3], 0.22, 0.22); } dm.updateMatrix(); streaks.setMatrixAt(i, dm.matrix); });
    streaks.instanceMatrix.needsUpdate = true;

    // crates + ship (S15-S17)
    shipG.position.x = shipX(t); shipG.rotation.x = Math.sin(t * 1.1) * 0.03 * (t > shipStart ? 1 : 0.3); shipG.position.y = Math.sin(t * 1.4) * 0.3;
    ship.sails.forEach(s => (s.scale.z = 0.8 + 0.2 * prog(t, shipStart, 2)));
    const nCr = t < T0(16) + 0.6 ? 0 : Math.round(NCR * prog(t, T0(16) + 0.6, 2.4, ease.linear));
    for (let i = 0; i < NCR; i++) { const c = crateCells[i]; const kk = i < nCr ? prog(t, T0(16) + 0.6 + (i / NCR) * 2.4, 0.25, ease.back) : 0; dm.position.set(c[0], c[1] + (1 - Math.min(1, kk)) * 3, c[2]); dm.rotation.set(0, 0, 0); dm.scale.setScalar(Math.max(0.001, kk)); dm.updateMatrix(); crates.setMatrixAt(i, dm.matrix); }
    crates.instanceMatrix.needsUpdate = true;
    vis(lbl350, t, w350, T0(16) + 1.4); if (lbl350.visible) pop(lbl350, t, w350);
    vis(lbl214, t, w214, T0(17)); if (lbl214.visible) pop(lbl214, t, w214);
    const lidK = prog(t, T0(17) + 0.9, 0.5, ease.back);
    lid.rotation.z = t >= T0(17) && t < T0(18) ? lidK * 1.9 : 0;

    // Gus
    let gusOn = false;
    if (t >= T0(17) + 0.9 && t < T0(18)) {
      gusOn = true; const k = prog(t, T0(17) + 1.0, 0.6, ease.out);
      const cw = tc.getWorldPosition(V3(0, 0, 0));
      gus.position.set(cw.x + 0.3, cw.y + 0.6 + k * 2.7, cw.z + 0.2);
      gus.rotation.set(Math.sin(t * 5) * 0.25 * k, -Math.PI / 2 + 0.6 + Math.sin(t * 3.3) * 0.5, Math.sin(t * 4) * 0.3 * k);
      gus.userData.flap(t, k < 0.9);
    } else if (t >= T0(21) + 0.1) {
      gusOn = true; const k = prog(t, T0(21) + 0.1, 1.0, ease.out);
      gus.position.set(tw.x + 1.3 + (1 - k) * 18, tw.y + 0.5 + (1 - k) * 10, tw.z + 0.9 + (1 - k) * 12); gus.rotation.set(0, -0.7 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.97);
    }
    gus.visible = gusOn; if (gusOn) gus.scale.setScalar(t >= T0(21) ? 1.2 : 1.5);
    vis(ugh, t, T0(17) + 1.8, T0(18)); if (ugh.visible) pop(ugh, t, T0(17) + 1.8);
    vis(nextB, t, T0(21) + 1.0, 1e9); if (nextB.visible) pop(nextB, t, T0(21) + 1.0);

    // macro rig (S18): sparks + rust, then insulating pad
    const ins = prog(t, (wSlip ?? T0(18) + 2.6), 0.8, ease.out);
    sparks.forEach((s, n) => { const lt = (t * 1.6 + s.ph) % 1; const on2 = inRig && ins < 0.5; s.s.visible = on2 && lt < 0.7; s.s.position.set(Math.cos(s.a) * s.v * lt, 5.3 + Math.sin(s.a) * s.v * lt * 0.6 + lt * 1.5, -2.6 + Math.abs(Math.sin(s.a)) * lt * 2); });
    const rust = prog(t, T0(18) + 0.3, 2.0);
    rigBarMat.color.setHex(0x4a4f55).lerp(new THREE.Color(0xa0522d), rust * (1 - ins));
    rigBar.scale.set(1 - 0.35 * rust * (1 - ins), 1 - 0.35 * rust * (1 - ins), 1);
    pad.position.x = lerp(-9, 0, ins); pad.visible = inRig && ins > 0;
    lblRig.visible = inRig && t > T0(18) + 0.4; lblRig.userData.set(ins < 0.3 ? 'CORROSION' : 'INSULATION');
    if (lblRig.visible) pop(lblRig, t, ins < 0.3 ? T0(18) + 0.4 : (wSlip ?? T0(18) + 2.6), 0.35);

    // finale labels
    vis(lblPatina, t, T0(19) + 1.4, T0(20)); if (lblPatina.visible) pop(lblPatina, t, T0(19) + 1.4);
    vis(title, t, T0(20) + 0.6, T0(21)); if (title.visible) pop(title, t, T0(20) + 0.6);
    vis(sub, t, T0(20) + 1.1, T0(21)); if (sub.visible) pop(sub, t, T0(20) + 1.1);
    if (title.visible || sub.visible) { dir.apply(t); camera.updateMatrixWorld(); const f = camera.getWorldDirection(V3(0, 0, 0)); hud.position.copy(camera.position).addScaledVector(f, 20); hud.quaternion.copy(camera.quaternion); }
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const tcW = t => { const p = tc.getWorldPosition(V3(0, 0, 0)); return p; };
  dir.add({ t0: 0, from: { pos: [-250, 2.4, 235], look: [-140, 5, 150] }, to: { pos: [-58, 10, 88], look: [0, 66, 0] }, ease: ease.linear, push: 0, drift: 0 })                // S0 harbour fly
    .add({ t0: T0(1), orbit: { center: [0, Y0, 0], radius: 70, radius2: 50, height: 30, height2: 34, a0: 1.25, a1: -0.65, lookY: 14 }, push: 0 })                                   // S1 stone statue
    .add({ t0: T0(2), orbit: { center: [0, 0, 0], radius: 50, radius2: 34, height: 52, height2: 46, a0: -0.1, a1: 1.4, lookY: 41 }, push: 0 })                                   // S2-3 cracks
    .add({ t0: T0(4), from: { pos: [WX - 15, 9, 17], look: [WX - 4, 1, 1] }, to: { pos: [WX + 13, 8, 15], look: [WX + 8, 1, 1] }, push: 0.05, drift: 0.2 })                // S4 workshop
    .add({ t0: T0(5), orbit: { center: [0, Y0, 0], radius: 64, radius2: 46, height: 14, height2: 30, a0: 0.15, a1: 1.15, lookY: 20 }, push: 0 })                                    // S5 panels fly in
    .add({ t0: T0(6), from: { pos: [30, Y0 + 24, 30], look: [0, Y0 + 8, 0] }, to: { pos: [15, Y0 + 19, 21], look: [0, Y0 + 10, 0] }, drift: 0.55 })                                // S6 slump
    .add({ t0: T0(7), orbit: { center: [0, Y0, 0], radius: 42, radius2: 30, height: 36, height2: 30, a0: -1.3, a1: 0.15, lookY: 16 }, push: 0 })                                  // S7-8 x-ray pylon
    .add({ t0: T0(9), from: { pos: [17, Y0 + 3, 21], look: [0, Y0 + 9, 0] }, to: { pos: [14, Y0 + 30, 16], look: [0, Y0 + 30, 0] }, push: 0 })                                      // S9 climb
    .add({ t0: T0(10), orbit: { center: [0, Y0, 0], radius: 44, radius2: 26, height: 30, height2: 22, a0: -1.2, a1: 0.9, lookY: 16 }, push: 0 })                                   // S10-11 breathe / tear
    .add({ t0: T0(12), orbit: { center: [0, Y0, 0], radius: 34, radius2: 23, height: 30, height2: 24, a0: -1.7, a1: -0.4, lookY: 17 }, push: 0 })                                  // S12-13 springs
    .add({ t0: T0(14), orbit: { center: [0, Y0, 0], radius: 52, radius2: 38, height: 34, height2: 26, a0: -1.5, a1: -0.2, lookY: 20 }, push: 0 });                                  // S14 gale
  dir.follow(T0(15), t => {                                                                                                                                                         // S15-16 pieces -> ship
    const u = clamp((t - T0(15)) / (T1(16) - T0(15)));
    const a = -0.3 + u * 0.6;
    const pA = [Math.sin(a) * 70, Y0 + 14 + u * 6, Math.cos(a) * 70], lA = [0, Y0 + 20, 0];
    const sx = shipX(t), pB = [sx - 36, 22, 196], lB = [sx + 2, 6, 140];
    const w = prog(t, T0(16) + 0.9, 2.0, ease.inOut);
    return { pos: pA.map((v, i) => lerp(v, pB[i], w)), look: lA.map((v, i) => lerp(v, lB[i], w)) };
  });
  dir.follow(T0(17), (t, u) => { const c = tcW(t), a = -0.25 + 1.1 * u, r = 10 - 2 * u; return { pos: [c.x + Math.sin(a) * r, c.y + 5 - u, c.z + Math.cos(a) * r], look: [c.x, c.y + 2.6, c.z] }; });   // S17 Gus
  dir.add({ t0: T0(18), orbit: { center: [MX, 5.5, -2], radius: 17, radius2: 9, height: 4.5, height2: 1.5, a0: 1.0, a1: -0.7, lookY: 0 }, push: 0 })                         // S18 joint
    .add({ t0: T0(19), orbit: { center: [0, Y0, 0], radius: 40, radius2: 29, height: 32, height2: 18, a0: -1.5, a1: 0.8, lookY: 23 }, push: 0 })                                    // S19 patina
    .add({ t0: T0(20), orbit: { center: [0, 0, 0], radius: 70, radius2: 50, height: 104, height2: 84, a0: -2.0, a1: 0.1, lookY: 66 }, push: 0 })                                    // S20 hero
    .add({ t0: T0(21), orbit: { center: [tw.x, tw.y, tw.z], radius: 13, radius2: 8, height: 5, height2: 2.5, a0: -1.6, a1: 0.5, lookY: 1.2 }, push: 0 });                         // S21 Gus on torch

  const pu = [T0(2), T0(7), T0(12), at(/^151|hundred/i, 0, 1.0), w300, w90, w1500, w50, w350, w214, T0(20) + 0.6].filter(x => x != null);
  dir.punch(pu.map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [wHeavy, wCost, T0(4) + 0.5, T0(5) + 0.2, wPenny, wEiffel, T0(9) + 0.3, w90, wSad, w350, w214, T0(19) + 1.4, T0(20) + 0.6, T0(21) + 1.0, T0(17) + 1.8].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(6) + 1.2, type: 'thud' }, { t: T0(11) + 0.5, type: 'thud' }, { t: T0(17) + 0.9, type: 'thud' }, { t: T0(8) + 2.6, type: 'ding' }, { t: (wSlip ?? T0(18) + 2.6) + 0.6, type: 'ding' }, { t: T0(19) + 4.0, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`liberty: ${L.panels.length} panels, ${barPanels.length} bars, ${chopPts.length} chop, ${NCR} crates`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
