// Grand Lisboa (Macau) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Frame: x = across the two flaring "lotus" faces, z = depth (front faces +z, toward the bridge), y = up.
import { withFollow, TZ, TW, TD, FH, NF, ROOF, CROWN, F0, wLotus, DZ, RX, RY, RZ, domeGeo, domePt, ribTube, growTube,
  mullionTex, bus, lotus } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const mk = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const Wd = words || [];
  const at = (re, after = 0, fb = 0) => (Wd.find(w => w.s >= after && re.test(w.w)) || {}).s ?? fb;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const occ = [];                                    // static meshes that may block cameras

  // ---------------- world: Macau peninsula + the bridge to Taipa ----------------
  const BX = 78;                                      // bridge / avenue axis (x)
  const by = z => (z < 110 ? 0 : 7 * ease.smooth(clamp((z - 110) / 160)));
  kit.plane(scene, [3000, 1300], P.ground, [0, -0.05, -540]);
  kit.water(scene, [3000, 2200], [0, -0.8, 1210]);
  kit.box(scene, [3000, 1.4, 6], 0xcfc8b8, [0, -1.2, 110]);                 // sea wall
  kit.plane(scene, [130, 30], P.concrete, [0, 0.02, 62]);                    // plaza in front of the plot
  kit.plane(scene, [1400, 18], 0x8e8c88, [0, 0.04, 78]);                     // avenue (along x)
  kit.plane(scene, [18, 720], 0x8e8c88, [BX, 0.05, -250]);                   // road north from the bridge
  for (let x = -680; x < 680; x += 9) kit.box(scene, [4, 0.05, 0.3], 0xffffff, [x, 0.05, 78]);
  // bridge deck, piers, lamps, rails
  const bridge = new THREE.Group(); scene.add(bridge);
  for (let z = 110; z < 1300; z += 20) {
    const y0 = by(z), y1 = by(z + 20), m = kit.box(bridge, [22, 1.2, 20.4], 0xb9b4aa, [BX, 0, z + 10], { center: true });
    m.position.y = (y0 + y1) / 2 - 0.6; m.rotation.x = -Math.atan2(y1 - y0, 20);
    if (z % 40 === 30) kit.box(bridge, [12, y0 + 2, 3], 0xa9a49a, [BX, -2, z]);
    for (const s of [-1, 1]) {
      const r = kit.box(bridge, [0.3, 1.1, 20.4], 0xe9e5dc, [BX + s * 10.8, 0, z + 10], { center: true }); r.position.y = (y0 + y1) / 2 + 0.55; r.rotation.x = m.rotation.x;
      kit.box(bridge, [0.3, 8, 0.3], 0x5d6470, [BX + s * 10.6, y0, z]);
      kit.box(bridge, [1.8, 0.3, 0.5], 0x5d6470, [BX + s * 9.9, y0 + 8, z]);
    }
  }
  // the old hotel next door (round tower) + office slabs: "every office block next door"
  const nbMat = mk(0x9fb0bf, { roughness: 0.4 });
  const nbTex = mullionTex(10); nbMat.map = nbTex;
  const nb = new THREE.Group(); scene.add(nb);
  for (const [x, z, w, d, h] of [[-150, -40, 30, 24, 170], [170, -50, 32, 26, 185], [-60, -180, 34, 26, 160], [110, -175, 30, 30, 195], [-230, -120, 28, 24, 150]])
    occ.push(kit.box(nb, [w, h, d], 0, [x, 0, z], { material: nbMat }));
  const oldLisboa = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 64, 16), mk(0xe8a54a)); oldLisboa.position.set(150, 32, 30); oldLisboa.castShadow = true; scene.add(oldLisboa); occ.push(oldLisboa);
  for (let y = 6; y < 64; y += 6) { const b = new THREE.Mesh(new THREE.CylinderGeometry(16.3, 16.3, 1.2, 16), kit.mat(0xffffff)); b.position.set(150, y, 30); scene.add(b); }
  const fill = [kit.city(scene, [-640, -640, 640, -100], { seed: 21, minH: 10, maxH: 75, cell: 26, fill: 0.78 }),
    kit.city(scene, [-640, -100, -115, 25], { seed: 22, minH: 10, maxH: 60, cell: 26, fill: 0.8 }),
    kit.city(scene, [190, -100, 640, 60], { seed: 23, minH: 10, maxH: 60, cell: 26, fill: 0.8 })];
  fill.forEach(g => g.traverse(o => o.isMesh && occ.push(o)));
  const rT = rng(5);
  for (let x = -62; x <= 62; x += 11) kit.tree(scene, [x, 0, 70], 1.1 + rT() * 0.4);
  for (let z = 110; z > -560; z -= 22) kit.tree(scene, [BX - 12, 0, z], 1.1 + rT() * 0.5);

  // traffic: bridge + north road (along z), avenue (along x)
  const cars = [];
  for (const [lane, dir] of [[BX - 4, 1], [BX + 4, -1]]) for (let n = 0; n < 42; n++)
    cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[(n * 3 + (dir > 0)) % 7], Math.PI / 2), axis: 'z', lane, dir, p0: n * 36 + (dir > 0 ? 17 : 0), v: 15 + (n % 4) * 2 });
  for (const [lane, dir] of [[74, 1], [82, -1]]) for (let n = 0; n < 14; n++)
    cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[(n * 5 + 2) % 7], 0), axis: 'x', lane, dir, p0: n * 70 + (dir > 0 ? 31 : 0), v: 12 + (n % 3) * 2 });
  on(t => cars.forEach(c => {
    if (c.axis === 'z') { const z = -420 + (((c.p0 + c.dir * c.v * t) % 1500) + 1500) % 1500; c.g.position.set(c.lane, by(z), z); c.g.rotation.y = c.dir > 0 ? -Math.PI / 2 : Math.PI / 2; }
    else { const x = -640 + (((c.p0 + c.dir * c.v * t) % 1280) + 1280) % 1280; c.g.position.set(x, 0, c.lane); c.g.rotation.y = c.dir > 0 ? 0 : Math.PI; }
  }));
  // people: plaza crowd + bridge walkers
  const crowd = kit.crowd(scene, 70, [-60, 57, 60, 67], 0, 3);
  crowd.forEach((p, n) => (p.userData.x0 = p.position.x));
  const bWalk = [];
  for (let n = 0; n < 26; n++) bWalk.push({ p: kit.person(scene, [0, 0, 0]), x: BX + (n % 2 ? 8.6 : -8.6), z0: 130 + n * 23, v: (n % 3 ? -1 : 1) * (1.2 + (n % 4) * 0.2) });
  on(t => {
    crowd.forEach((p, n) => { p.position.x = -60 + (((p.userData.x0 + 60) + t * (n % 2 ? 1.6 : -1.4) * (1 + (n % 4) * 0.2)) % 120 + 120) % 120; p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1; });
    bWalk.forEach(w => { const z = 120 + (((w.z0 - 120) + w.v * t) % 600 + 600) % 600; w.p.position.set(w.x, by(z), z); });
  });

  // ---------------- S0: the empty plot ----------------
  const hoard = new THREE.Group(); scene.add(hoard);
  for (const [w, d, x, z] of [[112, 0.4, 0, -40], [112, 0.4, 0, 54], [0.4, 94, -56, 7], [0.4, 94, 56, 7]]) kit.box(hoard, [w || 0.4, 3, d || 0.4], 0x4f8fd6, [x, 0, z]);
  const plotQ = kit.label(scene, '?', [0, 36, 10], 40, { color: '#ffb23d' });
  const PZ = 292, ped = kit.person(scene, [BX + 9.4, by(PZ), PZ], 1.05);
  const which = kit.bubble(scene, 'Which one?', [BX + 9.6, by(PZ) + 2.3, PZ], 1.6);

  // ---------------- the tower: instanced floors ----------------
  const glassMat = mk(0x9fb0bf, { roughness: 0.35, metalness: 0.15, emissive: 0xffb347, emissiveIntensity: 0 });
  const glassTex = mullionTex(8); glassTex.repeat.set(5, 1); glassMat.map = glassTex;
  const slabMat = mk(0xf1ece2, { roughness: 0.6 });
  const _o = new THREE.Object3D();
  const glassI = new THREE.InstancedMesh(new THREE.BoxGeometry(1, FH - 0.7, TD), glassMat, NF);
  const slabI = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.7, TD + 0.8), slabMat, NF);
  for (const m of [glassI, slabI]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }
  const gold = new THREE.Color(0xd9a640), grey = new THREE.Color(0x9fb0bf);
  const tFloor = f => T0(1) + 0.35 + f * 0.045;
  const tFlare = f => T0(5) + 1.5 + (NF - 1 - f) * 0.035;
  const towerW = (f, t) => lerp(TW, wLotus(f), prog(t, tFlare(f), 0.7, ease.out));
  function poseTower(t) {
    for (let f = 0; f < NF; f++) {
      const ta = tFloor(f), k = t < ta ? 0 : prog(t, ta, 0.35, ease.out), w = towerW(f, t);
      const y = f * FH + 12 * (1 - k), s = k > 0.002 ? 1 : 1e-4;
      _o.position.set(0, y + 0.7 + (FH - 0.7) / 2, TZ); _o.scale.set(w * s, s, s); _o.updateMatrix(); glassI.setMatrixAt(f, _o.matrix);
      _o.position.set(0, y + 0.35, TZ); _o.scale.set((w + 0.8) * s, s, s); _o.updateMatrix(); slabI.setMatrixAt(f, _o.matrix);
    }
    glassI.instanceMatrix.needsUpdate = slabI.instanceMatrix.needsUpdate = true;
  }
  const yF = f => f * FH;
  // naive roof plant (gone once the crown grows)
  const roofKit = new THREE.Group(); scene.add(roofKit);
  for (const [w, h, d, x, z] of [[8, 3, 6, -12, -4], [6, 4, 5, 10, 3], [12, 2, 4, 0, -8], [3, 5, 3, 16, -7]]) kit.box(roofKit, [w, h, d], 0xb9bfc6, [x, ROOF, TZ + z]);
  // crown petals
  const petalMat = mk(0xe2b04a, { roughness: 0.35, metalness: 0.2, emissive: 0xffc35a, emissiveIntensity: 0 });
  const petalGeo = new THREE.CylinderGeometry(0.3, 2.2, 1, 4); petalGeo.translate(0, 0.5, 0); petalGeo.rotateY(Math.PI / 4); petalGeo.scale(1.9, 1, 0.45);
  const petals = [];
  for (let i = -5; i <= 5; i++) for (const row of [-1, 1]) {
    const m = new THREE.Mesh(petalGeo, petalMat); m.castShadow = true;
    m.position.set(i * 7.6 + row * 1.9, ROOF, TZ + row * 6); m.rotation.set(row * 0.1, 0, -i * 0.13);
    m.userData.L = (CROWN - ROOF + 0.4) / Math.cos(i * 0.13) * (1 - Math.abs(i) * 0.04); m.userData.d = Math.abs(i) * 0.06 + (row > 0 ? 0 : 0.1);
    scene.add(m); petals.push(m);
  }
  // fins along the flared edges (feathers)
  const finGeo = new THREE.BoxGeometry(0.6, 1, 1.2); finGeo.translate(0, 0.5, 0);
  const fins = [];
  for (const s of [-1, 1]) for (const zz of [TZ + TD / 2 + 0.6, TZ - TD / 2 - 0.6]) for (let f = F0; f < NF - 1; f++) {
    const m = new THREE.Mesh(finGeo, petalMat); scene.add(m); fins.push({ m, s, zz, f });
  }

  // ---------------- S4/S5: lotus ----------------
  const LP = new THREE.Vector3(-92, 188, 78);
  const lot = lotus(scene, kit); lot.group.position.copy(LP); lot.group.scale.setScalar(1.1);
  const lblLotus = kit.label(scene, 'LOTUS', [LP.x, LP.y + 30, LP.z], 10, { color: '#ffd6e2' });

  // ---------------- S6/S7: overhang dimension + buses ----------------
  const FZ = TZ + TD / 2 + 2.2;                     // just in front of the front face
  const dimMat = mk(P.cable, { emissive: P.cable, emissiveIntensity: 0.5 });
  const yTop = yF(NF - 1) + 0.6;
  const dims = [1, -1].map(s => kit.rod(scene, [s * TW / 2, yTop, FZ], [s * (TW / 2 + 20), yTop, FZ], 0.45, 0, { material: dimMat }));
  const ticks = [];
  for (const s of [1, -1]) for (const x of [TW / 2, TW / 2 + 20]) ticks.push(kit.box(scene, [0.5, 5, 0.5], 0, [s * x, yTop - 2.5, FZ], { material: dimMat }));
  const shaftLine = kit.rod(scene, [TW / 2, yF(8), FZ], [TW / 2, yTop + 4, FZ], 0.3, 0, { material: dimMat });
  const lbl20 = kit.label(scene, '20 m', [TW / 2 + 10, yTop - 9, FZ + 1], 6);
  const buses = [bus(scene, kit, 0xf2c14e), bus(scene, kit, 0xe86a5c)];
  const lblBus = kit.label(scene, '> 1.5 BUSES', [TW / 2 + 12, yTop + 13, FZ + 3], 7);

  // ---------------- S9: multi-floor brackets ----------------
  const brMat = mk(0xff7a2b, { emissive: 0xff7a2b, emissiveIntensity: 0.6 });
  const brackets = [];
  for (const s of [-1, 1]) for (const zz of [TZ + TD / 2 + 0.3, TZ - TD / 2 - 0.3]) for (let fa = F0; fa < NF - 1; fa += 5) {
    const fb = Math.min(NF - 1, fa + 5), xa = s * TW / 2, xb = s * wLotus(fb) / 2;
    brackets.push(kit.rod(scene, [xa, yF(fa), zz], [xa, yF(fb) + 0.7, zz], 0.55, 0, { material: brMat }));
    brackets.push(kit.rod(scene, [xa, yF(fa), zz], [xb, yF(fb) + 0.7, zz], 0.55, 0, { material: brMat }));
    brackets.push(kit.rod(scene, [xa, yF(fb) + 0.7, zz], [xb, yF(fb) + 0.7, zz], 0.55, 0, { material: brMat }));
  }
  const lblBr = kit.label(scene, 'FLOORS WORK AS ONE', [0, yF(30), TZ + TD / 2 + 8], 5);

  // ---------------- S10: height bar ----------------
  const HB = [-64, TZ];
  const hBar = kit.rod(scene, [HB[0], 0, HB[1]], [HB[0], CROWN, HB[1]], 0.9, 0, { material: dimMat });
  const lbl258 = kit.label(scene, '258 m', [HB[0], CROWN + 14, HB[1]], 18);

  // ---------------- the podium: naive box -> golden egg ----------------
  const podMat = mk(0x9fb0bf, { roughness: 0.4 }); podMat.map = glassTex;
  const podium = kit.box(scene, [104, 30, 74], 0, [0, 0, DZ - 6], { material: podMat });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xdcae4c, roughness: 0.3, metalness: 0.25, flatShading: true, transparent: false, opacity: 1 });
  const dome = new THREE.Mesh(domeGeo(), domeMat); dome.position.set(0, 0, DZ); dome.castShadow = dome.receiveShadow = true; scene.add(dome);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(domeGeo(1.003), 1), new THREE.LineBasicMaterial({ color: 0x7a5a1c, transparent: true, opacity: 0.8 }));
  edges.position.copy(dome.position); scene.add(edges);
  // overlay for panel highlight (S15) and the LED show (S18)
  const ledGeo = domeGeo(1.008);
  const ledMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false });
  const led = new THREE.Mesh(ledGeo, ledMat); led.position.copy(dome.position); scene.add(led);
  const nTri = ledGeo.attributes.position.count / 3, triC = [];
  for (let i = 0; i < nTri; i++) { const p = ledGeo.attributes.position; triC.push(new THREE.Vector3((p.getX(3 * i) + p.getX(3 * i + 1) + p.getX(3 * i + 2)) / 3, (p.getY(3 * i) + p.getY(3 * i + 1) + p.getY(3 * i + 2)) / 3, (p.getZ(3 * i) + p.getZ(3 * i + 1) + p.getZ(3 * i + 2)) / 3)); }
  const rTri = rng(56), triRand = triC.map(() => rTri());
  const _c = new THREE.Color();
  function paintLed(fn) { const c = ledGeo.attributes.color; for (let i = 0; i < nTri; i++) { fn(i, _c); for (let v = 0; v < 3; v++) c.setXYZ(3 * i + v, _c.r, _c.g, _c.b); } c.needsUpdate = true; }
  const lbl8 = kit.label(scene, '8 STOREYS', [0, RY + 14, DZ + 16], 6);
  // S13: too heavy
  const lblHeavy = kit.label(scene, 'TOO HEAVY!', [0, RY + 14, DZ + 16], 6.5, { color: '#ff5a3d', stroke: '#ffffff' });
  const cracks = [];
  for (let n = 0; n < 14; n++) { const a = n / 14 * Math.PI * 2, r0 = 1.02; cracks.push({ m: kit.rod(scene, [Math.sin(a) * RX * r0, 0.15, DZ + Math.cos(a) * RZ * r0], [Math.sin(a + 0.08) * (RX + 22), 0.15, DZ + Math.cos(a + 0.08) * (RZ + 22)], 0.35, 0x2b2b2b) }); }
  // S14: ribs
  const ribMat = mk(0xfff3d6, { emissive: 0xffc35a, emissiveIntensity: 0.35 });
  const ribs = [];
  for (let j = 0; j < 16; j++) { const ph = j / 16 * Math.PI * 2, pts = []; for (let s = 0; s <= 12; s++) pts.push(domePt(Math.PI / 2 * (1 - s / 12), ph, -1.2)); ribs.push(ribTube(pts, 0.7, ribMat)); }
  for (const th of [1.25, 0.9, 0.5]) { const pts = []; for (let s = 0; s <= 40; s++) pts.push(domePt(th, s / 40 * Math.PI * 2, -1.2)); ribs.push(ribTube(pts, 0.55, ribMat)); }
  ribs.forEach(m => scene.add(m));
  const lblShell = kit.label(scene, 'THIN SHELL + RIBS', [0, RY + 13, DZ + 10], 6);
  // S15: counter
  const counts = ['800', '1,600', '2,400', '3,200', '4,000', '4,800', '5,600 SIZES'].map(s => kit.label(scene, s, [0, 0, 0], 7));

  // ---------------- S16: factory + crane ----------------
  const FX = -165, FZZ = 62;
  const fac = new THREE.Group(); fac.position.set(FX, 0, FZZ); scene.add(fac);
  kit.box(fac, [60, 0.6, 24], 0x9aa1a8, [0, 12, 0]);
  for (let x = -30; x <= 30; x += 10) for (const z of [-11.6, 11.6]) kit.box(fac, [0.8, 12, 0.8], 0x7d848b, [x, 0, z]);
  kit.box(fac, [60, 12, 0.5], 0xb8bec4, [0, 0, -12]);
  kit.box(fac, [62, 0.3, 26], 0x8d9399, [0, 0, 0]);
  kit.box(fac, [64, 0.9, 4], 0x3f4347, [6, 0.3, 0]);
  const panelGeo = new THREE.CylinderGeometry(3.4, 3.4, 0.35, 3); panelGeo.rotateX(Math.PI / 2);
  const panelMat = mk(0xe2b04a, { roughness: 0.3, metalness: 0.2 });
  const frameMat = mk(0x5d6470);
  const mkPanel = parent => { const g = new THREE.Group(); const a = new THREE.Mesh(panelGeo, panelMat); const b = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.22, 4, 3), frameMat); b.rotation.z = Math.PI / 2; a.rotation.z = Math.PI / 2; g.add(a, b); a.castShadow = true; parent.add(g); return g; };
  const line = []; for (let n = 0; n < 8; n++) line.push(mkPanel(fac));
  const facWorkers = kit.crowd(fac, 10, [-26, 3, 26, 9], 0, 9);
  const lblFac = kit.label(scene, 'FACTORY-MADE UNITS', [FX - 4, 17, FZZ], 3.1);
  const crn = kit.crane(scene, [-112, 34], 74, 56);
  const hangPanel = mkPanel(scene);
  const PT = domePt(1.05, -0.95, 0.6), PN = domePt(1.05, -0.95, 7);
  const fixed = mkPanel(scene); fixed.position.copy(PT); fixed.lookAt(domePt(1.05, -0.95, 10)); fixed.rotateY(Math.PI / 2);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 3); gus.visible = false;
  const whoa = kit.bubble(scene, 'Whoa!', [0, 0, 0], 3.2);
  const lbl16k = kit.label(scene, '16,000 COLOURS', [0, RY + 16, DZ + 6], 7);
  const title = kit.label(scene, 'GRAND LISBOA', [0, 326, TZ], 34);
  const sub = kit.label(scene, 'Macau · 2008', [0, 282, TZ], 18);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 3.2);
  const GT = new THREE.Vector3(5, ROOF + 0.7, TZ + 11);   // Gus perch on the crown

  // ---------------- timeline ----------------
  sun.target.position.set(0, 0, 0);
  const hideAll = [which, plotQ, lblLotus, lbl20, lblBus, lblBr, lbl258, lbl8, lblHeavy, lblShell, ...counts, lblFac, whoa, lbl16k, title, sub, next];
  on(t => {
    hideAll.forEach(o => (o.visible = false));
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    // S0 plot
    hoard.visible = t < tFloor(0);
    if (t < T0(1)) { plotQ.visible = true; pop(plotQ, t, 0.6); plotQ.position.y = 26 + Math.sin(t * 3) * 1.5; }

    if (t >= T0(3) + 0.5 && t < T0(4)) { which.visible = true; pop(which, t, T0(3) + 0.5); }
    ped.rotation.y = Math.sin(t * 2) * 0.3;
    // tower floors + colour
    poseTower(t);
    const g = prog(t, T0(5) + 1.5, 1.6);
    glassMat.color.copy(grey).lerp(gold, g);
    glassMat.emissiveIntensity = t >= T0(4) && t < T0(5) + 2 ? 0.45 * Math.max(0, Math.sin((t - T0(4)) * 5)) * (1 - prog(t, T0(5) + 1.2, 0.8)) : (t >= T0(19) ? 0.12 * prog(t, T0(19), 1.5) : 0);
    roofKit.visible = t >= tFloor(NF - 1) && t < tFlare(NF - 1);
    petals.forEach(m => { const k = prog(t, tFlare(NF - 1) + 0.3 + m.userData.d, 0.6, ease.back); m.visible = k > 0.01; m.scale.set(1, Math.max(0.01, k * m.userData.L), 1); });
    petalMat.emissiveIntensity = t >= T0(19) ? 0.25 * prog(t, T0(19), 1.5) : 0;
    fins.forEach(({ m, s, zz, f }) => {
      const k = prog(t, tFlare(f) + 0.3, 0.4); m.visible = k > 0.01;
      const xa = s * towerW(f, t) / 2, xb = s * towerW(f + 1, t) / 2;
      m.position.set(xa, yF(f), zz); m.rotation.z = -Math.atan2(xb - xa, FH); m.scale.set(1, Math.max(0.01, k * Math.hypot(xb - xa, FH)), 1);
    });
    // S4/S5 lotus
    const lotOn = t >= T0(4) && t < T0(6);
    lot.group.visible = lotOn;
    if (lotOn) {
      lot.set(prog(t, T0(5) + 0.1, 1.3, ease.out));
      const out = prog(t, T0(5) + 2.9, 0.5, ease.in);
      lot.group.scale.setScalar(Math.max(0.01, 1.1 * prog(t, T0(4) + 0.1, 0.5, ease.back) * (1 - out)));
      lot.group.rotation.y = t * 0.6; lot.group.position.y = LP.y + Math.sin(t * 2) * 1.2;
      if (t >= T0(5) + 0.4 && out < 0.5) { lblLotus.visible = true; pop(lblLotus, t, T0(5) + 0.4); }
    }
    // S6/S7 dimension + buses
    const dimOn = t >= T0(6) && t < T0(8);
    const dk = prog(t, T0(6) + 0.7, 1.0, ease.out);
    dims.forEach(r => kit.growRod(r, dimOn ? dk : 0)); ticks.forEach(b => (b.visible = dimOn && dk > 0.05));
    kit.growRod(shaftLine, dimOn ? prog(t, T0(6) + 0.2, 0.8) : 0);
    if (dimOn && t >= at(/^20/, T0(6), T0(6) + 2.5)) { lbl20.visible = true; pop(lbl20, t, at(/^20/, T0(6), T0(6) + 2.5)); }
    buses.forEach((b, n) => {
      const ta = T0(7) + 0.3 + n * 0.7, k = prog(t, ta, 0.9, ease.out);
      b.visible = t >= ta && t < T0(8);
      b.position.set(lerp(TW / 2 - 10, TW / 2 + 6 + n * 12, k), yTop + 1.2 + (n ? Math.sin(t * 6) * 0.25 : 0), FZ + 2);
    });
    if (t >= T0(7) + 1.8 && t < T0(8)) { lblBus.visible = true; pop(lblBus, t, T0(7) + 1.8); }
    // S8/S9 x-ray brackets
    const xr = t >= T0(8) && t < T0(10) + 0.3 ? prog(t, T0(8) + 0.2, 0.5) * (1 - prog(t, T0(10), 0.3)) : 0;
    if (glassMat.transparent !== xr > 0) { glassMat.transparent = xr > 0; glassMat.needsUpdate = true; } glassMat.opacity = 1 - 0.75 * xr; glassMat.depthWrite = xr < 0.5;
    const bk = prog(t, T0(9) + 0.3, 2.4, ease.out);
    brackets.forEach((r, n) => kit.growRod(r, xr > 0 ? clamp(bk * 1.6 - (n % 9) * 0.06) : 0));
    brMat.emissiveIntensity = 0.6 + 1.2 * Math.max(0, Math.sin(clamp((t - (T0(9) + 3.2)) / 0.6) * Math.PI));
    if (t >= T0(9) + 2.6 && t < T0(10)) { lblBr.visible = true; pop(lblBr, t, T0(9) + 2.6); }
    // S10 height
    const hk = t >= T0(10) && t < T0(11) ? prog(t, T0(10) + 0.2, 2.6, ease.inOut) : 0;
    kit.growRod(hBar, hk);
    const t258 = at(/258/, T0(10), T0(10) + 2.4);
    if (t >= t258 && t < T0(11)) { lbl258.visible = true; pop(lbl258, t, t258); }

    // podium: box -> dome (S12)
    const sink = prog(t, T0(12) + 0.2, 0.6, ease.in);
    podium.visible = t >= tFloor(0) && sink < 0.99;
    podium.scale.y = Math.max(0.01, (t < tFloor(0) ? 0 : prog(t, tFloor(0), 0.6, ease.out)) * (1 - sink));
    const dg = prog(t, T0(12) + 0.6, 1.0, ease.back);
    const squash = t >= T0(13) && t < T0(14) ? 1 - 0.07 * Math.abs(Math.sin((t - T0(13) - 0.3) * 5)) * (t > T0(13) + 0.3) : 1;
    dome.visible = edges.visible = dg > 0.01;
    dome.scale.set(Math.max(0.01, dg), Math.max(0.01, dg * squash), Math.max(0.01, dg)); edges.scale.copy(dome.scale); led.scale.copy(dome.scale);
    if (t >= at(/^eight/, T0(12), T0(12) + 2.5) && t < T0(13)) { lbl8.visible = true; pop(lbl8, t, at(/^eight/, T0(12), T0(12) + 2.5)); }
    // S13 heavy: grey solid, cracks
    const hv = t >= T0(13) && t < T0(14) + 0.4 ? prog(t, T0(13) + 0.1, 0.4) * (1 - prog(t, T0(14), 0.4)) : 0;
    domeMat.color.set(0xdcae4c).lerp(new THREE.Color(0x8c8c88), hv);
    cracks.forEach((c, n) => kit.growRod(c.m, t >= T0(13) && t < T0(14) ? prog(t, T0(13) + 0.5 + (n % 5) * 0.1, 0.6, ease.out) : 0));
    if (t >= T0(13) + 0.6 && t < T0(14)) { lblHeavy.visible = true; pop(lblHeavy, t, T0(13) + 0.6); }
    // S14 x-ray ribs
    const rx = t >= T0(14) && t < T0(15) + 0.3 ? prog(t, T0(14) + 0.1, 0.5) * (1 - prog(t, T0(15), 0.3)) : 0;
    if (domeMat.transparent !== rx > 0) { domeMat.transparent = rx > 0; domeMat.needsUpdate = true; } domeMat.opacity = 1 - 0.78 * rx; domeMat.depthWrite = rx < 0.5; edges.material.opacity = 0.8 - 0.5 * rx;
    const rk = prog(t, T0(14) + 0.4, 2.4, ease.out);
    ribs.forEach((m, n) => growTube(m, rx > 0 ? clamp(rk * 1.5 - (n % 8) * 0.06) : 0));
    if (t >= T0(14) + 1.8 && t < T0(15)) { lblShell.visible = true; pop(lblShell, t, T0(14) + 1.8); }
    // S15 panel sweep + counter; S18 LED show
    const s15 = t >= T0(15) && t < T0(16), s18 = t >= T0(18);
    if (s15) {
      const sw = lerp(-RX - 2, RX + 2, prog(t, T0(15) + 0.4, D(15) - 1.2, ease.linear));
      paintLed((i, c) => { const on = triC[i].x < sw + triRand[i] * 8; c.setHSL(triRand[i], on ? 0.75 : 0, on ? 0.62 : 1); });
      ledMat.opacity = 0.6; led.visible = true;
      const t56 = at(/5600|5,600/, T0(15), T0(15) + 4.5), n = counts.length;
      const idx = t >= t56 ? n - 1 : Math.min(n - 2, Math.floor(prog(t, T0(15) + 0.4, t56 - T0(15) - 0.4, ease.linear) * (n - 1)));
      const cx = lerp(-34, 18, prog(t, T0(15), D(15) + 0.12, ease.cruise));
      if (t >= T0(15) + 0.4) { const L = counts[idx]; L.visible = true; L.position.set(cx, 47, DZ + 34); if (idx === n - 1) pop(L, t, t56); else kit.popScale(L, 1); }
    } else if (s18) {
      const fade = prog(t, T0(18) + 0.3, 0.6) * (t >= T0(19) ? 1 - 0.35 * prog(t, T0(19), 1) : 1);
      paintLed((i, c) => { const p = triC[i]; c.setHSL(((Math.atan2(p.x, p.z) / (Math.PI * 2) + p.y * 0.012 - t * 0.35) % 1 + 1) % 1, 0.9, 0.55 + 0.15 * Math.sin(t * 6 + triRand[i] * 6)); });
      ledMat.opacity = 0.85 * fade; led.visible = fade > 0.01;
      const t16 = at(/^16/, T0(18), T0(18) + 4.5);
      if (t >= t16 && t < T0(19)) { lbl16k.visible = true; pop(lbl16k, t, t16); }
    } else { led.visible = false; }

    // S16 factory + crane
    line.forEach((pn, n) => { const u = ((t - T0(16)) * 0.32 + n / 8) % 1; pn.position.set(lerp(-30, 36, (u + 1) % 1), 2.4, 0); pn.rotation.y = 0; pn.visible = t >= T0(15); });
    facWorkers.forEach((p, n) => (p.position.x = -26 + ((n * 7 + t * 2) % 52)));
    if (t >= T0(16) + 0.4 && t < T0(16) + 1.8) { lblFac.visible = true; pop(lblFac, t, T0(16) + 0.4); }
    crn.group.visible = t >= T0(15) && t < T0(19);
    const hp = prog(t, T0(16) + 0.6, D(16) - 0.4, ease.inOut);
    const A = new THREE.Vector3(FX + 34, 2.4, FZZ), Bp = new THREE.Vector3(-95, 62, 40);
    const hpos = hp < 0.45 ? A.clone().lerp(Bp, ease.inOut(hp / 0.45)) : (hp < 0.85 ? Bp.clone().lerp(PN, ease.inOut((hp - 0.45) / 0.4)) : PN.clone().lerp(PT, ease.inOut((hp - 0.85) / 0.15)));
    hangPanel.visible = t >= T0(16) && t < T0(17); hangPanel.position.copy(hpos); hangPanel.rotation.set(0, t * 0.5 * (1 - hp), 0);
    fixed.visible = t >= T1(16) - 0.1 && t < T0(19);
    if (crn.group.visible) crn.aim(hpos.x, hpos.y + 3.6, hpos.z);

    // Gus: S2 lands on the naive roof; S17 dome slide; S20 perch on the crown
    let gOn = false;
    if (t >= T0(2) - 0.35 && t < T0(3)) {
      gOn = true; const k = prog(t, T0(2) - 0.35, 0.9, ease.out);
      gus.position.set(lerp(50, 6, k), ROOF + 0.7 + lerp(26, 0, k), lerp(TZ + 50, TZ + 6, k)); gus.rotation.y = 2.4; gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(17) && t < T0(18)) {
      gOn = true; const land = prog(t, T0(17), 1.0, ease.out), ts = T0(17) + 1.3, sl = clamp((t - ts) / 2.2);
      const th = (Math.PI / 2 - 0.02) * sl * sl;
      if (t < ts) { const p = domePt(0.02, 0, 1.2); gus.position.set(p.x + lerp(-30, 0, land), p.y + lerp(22, 0, land), p.z + lerp(-10, 0, land)); gus.rotation.set(0, -Math.PI / 2, 0); gus.userData.flap(t, land < 0.98); }
      else if (sl < 1) { const p = domePt(Math.max(0.02, th), 0, 1.0); gus.position.copy(p); gus.rotation.set(th * 0.9, -Math.PI / 2 + Math.sin(t * 9) * 0.25 * sl, 0); gus.userData.flap(t, true); }
      else { const k = prog(t, ts + 2.2, 0.5, ease.out); const p = domePt(Math.PI / 2 - 0.02, 0, 1.0); gus.position.set(p.x, Math.abs(Math.sin(k * Math.PI)) * 2, p.z + 3 + k * 4); gus.rotation.set(0, -Math.PI / 2 + k * 4, 0); gus.userData.flap(t, false); }
      gus.rotation.order = 'YXZ';
      if (t >= ts + 0.2) { whoa.visible = true; whoa.position.copy(gus.position).add(new THREE.Vector3(1.5, 4.2, 0)); pop(whoa, t, ts + 0.2); }
    } else if (t >= T0(20) - 0.2) {
      gOn = true; const k = prog(t, T0(20) - 0.2, 1.3, ease.out);
      gus.rotation.set(0, 0, 0); gus.position.set(GT.x + lerp(30, 0, k), GT.y + lerp(20, 0, k), GT.z + lerp(30, 0, k)); gus.rotation.y = -0.9 + Math.sin(t * 2) * 0.2 * (k > 0.98); gus.userData.flap(t, k < 0.98);
      if (t >= T0(20) + 1.1) { next.visible = true; next.position.set(GT.x + 1.5, GT.y + 4.8, GT.z); pop(next, t, T0(20) + 1.1); }
    }
    gus.visible = gOn;

    // S19 titles
    if (t >= T0(19) + 0.5 && t < T0(20)) { title.visible = sub.visible = true; pop(title, t, T0(19) + 0.5); pop(sub, t, T0(19) + 1.0); }
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const yt = yTop;
  dir.add({ t0: 0, from: { pos: [BX + 8, 9.5, 380], look: [20, 26, 0] }, to: { pos: [BX + 6, 12, 215], look: [6, 30, 0] }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(1), from: { pos: [190, 40, 230], look: [0, 70, -10] }, to: { pos: [150, 120, 200], look: [0, 110, -10] } })
    .add({ t0: T0(2) - 0.35, from: { pos: [44, ROOF + 18, TZ + 46], look: [6, ROOF + 1, TZ + 6] }, to: { pos: [22, ROOF + 7, TZ + 24], look: [6, ROOF + 1, TZ + 6] }, push: 0.05 })
    .add({ t0: T0(3), from: { pos: [BX + 12, by(PZ + 12) + 2.4, PZ + 12], look: [BX - 25, 45, 0] }, to: { pos: [BX + 11.5, by(PZ + 7) + 2.3, PZ + 7], look: [BX - 40, 50, 0] }, push: 0, drift: 0 })
    .add({ t0: T0(4), from: { pos: [-175, 235, 165], look: [-70, 178, 40] }, to: { pos: [-20, 222, 150], look: [-25, 192, 0] }, drift: 0.3, push: 0.05 })
    .add({ t0: T0(6), from: { pos: [112, 196, 74], look: [32, yt - 2, FZ] }, to: { pos: [58, yt + 8, 44], look: [30, yt - 1, FZ] }, drift: 0.4 })
    .add({ t0: T0(7), from: { pos: [92, yt - 18, 64], look: [36, yt + 2, FZ] }, to: { pos: [64, yt - 6, 42], look: [36, yt + 2, FZ] }, drift: 0.25 })
    .add({ t0: T0(8), orbit: { center: [0, 0, TZ], radius: 100, radius2: 72, height: 140, height2: 205, a0: 1.0, a1: -0.25, lookY: 175 }, push: 0, drift: 0 })
    .add({ t0: T0(10), from: { pos: [150, 10, 150], look: [10, 60, TZ] }, to: { pos: [205, 230, 215], look: [10, 215, TZ] }, ease: ease.inOut, push: 0.04 })
    .add({ t0: T0(11), from: { pos: [95, 150, 120], look: [0, 125, TZ] }, to: { pos: [92, 24, 128], look: [0, 22, DZ] }, ease: ease.cruise, drift: 0.3 })
    .add({ t0: T0(13), from: { pos: [-125, 32, 140], look: [0, 22, DZ] }, to: { pos: [-82, 16, 104], look: [0, 22, DZ] }, drift: 0.3 })
    .add({ t0: T0(14), orbit: { center: [0, 0, DZ], radius: 118, radius2: 92, height: 58, height2: 34, a0: -0.7, a1: 0.45, lookY: 22 }, push: 0 })
    .add({ t0: T0(15), from: { pos: [-82, 24, 98], look: [-30, 26, 48] }, to: { pos: [44, 30, 98], look: [14, 28, 50] }, push: 0, drift: 0.06 })
    .add({ t0: T0(16), from: { pos: [-205, 14, 98], look: [-160, 6, 62] }, to: { pos: [-110, 40, 110], look: [-50, 28, 40] }, ease: ease.inOut, drift: 0.05 });
  dir.follow(T0(17), (t, u) => {
    const p = gus.position;
    return { pos: [p.x + 16 + 4 * u, p.y + 6, p.z + 22], look: [p.x, p.y + 2, p.z] };
  });
  dir.add({ t0: T0(18), orbit: { center: [0, 0, DZ], radius: 104, radius2: 78, height: 42, height2: 16, a0: 1.0, a1: -0.45, lookY: 24 }, push: 0 });
  dir.follow(T0(19), (t) => {
    const a = prog(t, T0(19), D(19) + 0.12, ease.cruise), b = prog(t, T0(20) - 0.1, T1(20) + 0.7 - T0(20), ease.inOut);
    const p0 = new THREE.Vector3(300, 45, 390).lerp(new THREE.Vector3(185, 110, 290), a), l0 = new THREE.Vector3(0, 150, TZ);
    const p1 = new THREE.Vector3(GT.x + 11, GT.y + 5, GT.z + 14), l1 = new THREE.Vector3(GT.x, GT.y + 2.5, GT.z);
    // gentle orbit on the final approach so the last shot keeps moving
    const pos = p0.lerp(p1, b); const ang = 0.5 * b; const rel = pos.clone().sub(GT); rel.applyAxisAngle(new THREE.Vector3(0, 1, 0), ang * (1 - b) + 0.25 * Math.max(0, (t - T0(20)) / 2));
    const lk = l0.lerp(l1, b);
    return { pos: GT.clone().add(rel).toArray(), look: lk.toArray() };
  });
  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), T0(4), T0(8), T0(11), T0(13), at(/^20/, T0(6)), at(/half/, T0(7)), at(/258/), at(/^eight/, T0(12)), at(/5600|5,600/), at(/^16/, T0(18)), T0(19) + 0.5]
    .filter(x => x).map(t => ({ t, amount: 6 })));

  // sound
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.6, T0(5) + 0.4, at(/^20/, T0(6)), T0(7) + 1.8, T0(9) + 2.6, at(/258/), at(/^eight/, T0(12)), T0(14) + 1.8, at(/5600|5,600/), T0(16) + 0.4, at(/^16/, T0(18)), T0(19) + 0.5, T0(20) + 1.1]
    .filter(x => x).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4), type: 'ding' }, { t: T0(8), type: 'ding' }, { t: T0(12) + 0.7, type: 'thud' }, { t: T0(13) + 0.3, type: 'thud' }, { t: T1(16) - 0.2, type: 'thud' }, { t: T0(17) + 3.5, type: 'thud' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: warn when static city geometry sits right in front of the camera
  scene.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(), fwd = new THREE.Vector3();
  const cuts = dir.cutTimes();
  cuts.forEach((c0, i) => {
    const c1 = cuts[i + 1] ?? timing.duration;
    for (const t of [c0 + 0.05, (c0 + c1) / 2, c1 - 0.05]) {
      if (dir.shots[i].fn) continue;
      dir.apply(t); camera.updateMatrixWorld(); camera.getWorldDirection(fwd);
      ray.set(camera.position, fwd); ray.far = 60;
      const hit = ray.intersectObjects(occ, false)[0];
      if (hit) console.error(`grand-lisboa: shot ${i} at ${t.toFixed(1)}s blocked by city at ${hit.distance.toFixed(0)} m`);
      if (!kit.isClear(occ, camera.position.toArray(), [0, 120, TZ], 1)) console.error(`grand-lisboa: shot ${i} at ${t.toFixed(1)}s tower hidden by city`);
    }
  });

  console.error(`grand-lisboa: ${cuts.length} shots, ${nTri} dome panels, ${brackets.length} bracket members`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
