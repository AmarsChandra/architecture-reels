// Fondation Louis Vuitton (Paris, Frank Gehry) — scene + shot list. One block of actions per script sentence.
import { BASIN, WS, instBoxes, paneTexture, fritTexture, ductalTexture, sailFn, sailGeo, setCellColor, liveLabel, forest, parisBlocks, eiffel, parkTrain, withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- ground (with a hole for the water garden) ----------------
  const B = BASIN, GR = 0x9ccf7a;
  kit.plane(scene, [3000, 1500 + B.z0], GR, [0, 0, (-1500 + B.z0) / 2]);
  kit.plane(scene, [3000, 1500 - B.z1], GR, [0, 0, (1500 + B.z1) / 2]);
  kit.plane(scene, [1500 + B.x0, B.z1 - B.z0], GR, [(-1500 + B.x0) / 2, 0, (B.z0 + B.z1) / 2]);
  kit.plane(scene, [1500 - B.x1, B.z1 - B.z0], GR, [(1500 + B.x1) / 2, 0, (B.z0 + B.z1) / 2]);
  const BW = B.x1 - B.x0, BD = B.z1 - B.z0, BCX = (B.x0 + B.x1) / 2, BCZ = (B.z0 + B.z1) / 2;
  kit.box(scene, [BW, 0.4, BD], 0x8b9296, [BCX, B.y - 0.4, BCZ]);                 // basin floor
  for (const [w, d, x, z] of [[BW, 0.6, BCX, B.z0], [BW, 0.6, BCX, B.z1], [0.6, BD, B.x0, BCZ], [0.6, BD, B.x1, BCZ]]) kit.box(scene, [w, -B.y + 0.25, d], 0xc9c4ba, [x, B.y, z]);
  const lid = kit.plane(scene, [BW, BD], GR, [BCX, 0.01, BCZ]);                     // lawn until the water garden is built
  const water = kit.water(scene, [BW - 0.6, BD - 0.6], [BCX, B.y + 0.1, BCZ]); water.visible = false;
  // forecourt + paths
  kit.box(scene, [150, 0.06, 40], 0xe3ddd0, [0, 0, -52]);
  kit.box(scene, [3000, 0.08, 12], 0x55595e, [0, 0, -120]);                         // road along the north edge
  for (let x = -1500; x < 1500; x += 12) kit.box(scene, [5, 0.1, 0.4], 0xf4f1ea, [x, 0.02, -120]);
  const pathA = V3(-200, 0, 145), pathB = V3(-48, 0, 40);
  { const L = pathA.distanceTo(pathB), m = kit.box(scene, [L, 0.05, 5], 0xe8dcc0, [0, 0, 0]); m.position.copy(pathA).lerp(pathB, 0.5); m.rotation.y = -Math.atan2(pathB.z - pathA.z, pathB.x - pathA.x); }

  // ---------------- context: Bois de Boulogne, Paris, La Défense ----------------
  const rT = rng(21), treeList = [];
  const inSite = (x, z) => (x > -115 && x < 190 && z > -75 && z < 175) || Math.abs(z + 120) < 9 || (x > WS.x - 45 && x < WS.x + 45 && z > WS.z - 50 && z < WS.z + 50);
  const nearPath = (x, z) => { const d = pathB.clone().sub(pathA), p = V3(x, 0, z).sub(pathA), k = clamp(p.dot(d) / d.lengthSq()); return p.sub(d.multiplyScalar(k)).length() < 5; };
  const inTrack = (x, z) => Math.hypot((x + 112) / 26, (z - 102) / 16) < 1.25;
  for (let i = 0; i < 1500; i++) { const x = -650 + rT() * 1100, z = -560 + rT() * 1000; if (inSite(x, z) || nearPath(x, z) || inTrack(x, z)) continue; treeList.push([x, z, 1.6 + rT() * 1.6]); }
  // a denser band along the hook path so the opening dolly brushes past trunks
  for (let k = 0.02; k < 0.92; k += 0.035) { const p = pathA.clone().lerp(pathB, k); for (const s of [-1, 1]) { const off = s * (7 + rT() * 6); const x = p.x + off * 0.57, z = p.z + off * 0.82; if (!inTrack(x, z)) treeList.push([x, z, 1.8 + rT() * 1.3]); } }
  forest(scene, kit, treeList);
  parisBlocks(scene, kit, rng, { x0: 480, z0: -520, x1: 1000, z1: 320, cell: 32, seed: 4 });
  const eif = eiffel(scene, kit); eif.position.set(760, 0, -260); eif.scale.setScalar(0.85);
  const rD = rng(9);
  for (let i = 0; i < 14; i++) kit.box(scene, [26 + rD() * 18, 70 + rD() * 120, 26 + rD() * 18], [0x8fb8d6, 0xb4bcc6, 0x9fb6c8][i % 3], [-620 - rD() * 160, 0, -260 + i * 34]);

  // traffic, joggers, park train
  const cars = [];
  for (let i = 0; i < 16; i++) cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[i % P.cars.length]), dir: i % 2 ? 1 : -1, x0: i * 97, v: 11 + (i % 4) * 2 });
  on(t => cars.forEach(c => { const x = -700 + ((((c.x0 + c.v * t) % 1400) + 1400) % 1400); c.g.position.set(c.dir > 0 ? x : -x, 0, -120 + c.dir * 2.8); c.g.rotation.y = c.dir > 0 ? 0 : Math.PI; }));
  const joggers = [];
  for (let i = 0; i < 12; i++) joggers.push({ p: kit.person(scene, [0, 0, 0]), k0: i / 12, v: 0.018 + (i % 3) * 0.004, side: (i % 2 ? 1 : -1) * 1.1 });
  on(t => joggers.forEach((j, n) => { const k = (j.k0 + j.v * t) % 1, p = pathA.clone().lerp(pathB, k); j.p.position.set(p.x + j.side * 0.6, Math.abs(Math.sin(t * 9 + n)) * 0.18, p.z + j.side * 0.8); }));
  const train = parkTrain(kit, scene, 3);
  on(t => train.forEach((c, n) => { const a = t * 0.55 - n * 0.27, x = -112 + Math.cos(a) * 26, z = 102 + Math.sin(a) * 16; c.position.set(x, 0, z); c.rotation.y = -Math.atan2(Math.cos(a) * 16, -Math.sin(a) * 26); }));
  { const pts = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2; pts.push(V3(-112 + Math.cos(a) * 26, 0.12, 102 + Math.sin(a) * 16)); }
    for (let i = 0; i < 64; i++) { const m = kit.box(scene, [pts[i].distanceTo(pts[i + 1]) + 0.1, 0.12, 1.8], 0x8a7660, [0, 0, 0]); m.position.copy(pts[i]).lerp(pts[i + 1], 0.5); m.rotation.y = -Math.atan2(pts[i + 1].z - pts[i].z, pts[i + 1].x - pts[i].x); } }
  const plaza = kit.crowd(scene, 40, [-60, -66, 60, -38], 0, 5);
  on(t => plaza.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -60 + (((x0 + 60) + t * (1.2 + (n % 4) * 0.3) * (n % 2 ? 1 : -1)) % 120 + 120) % 120; }));

  // ---------------- S0-S1: bowling alley -> naive two-storey box ----------------
  const alley = new THREE.Group(); scene.add(alley);
  kit.box(alley, [70, 7, 34], 0xd9c7a6, [0, 0, 0]);
  kit.box(alley, [70.2, 1.6, 34.2], 0x5a6a78, [0, 2.4, 0], { roughness: 0.3 });
  kit.box(alley, [72, 0.6, 36], 0xb7a382, [0, 7, 0]);
  const pin = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [1.4, 0], [1.9, 1.6], [1.5, 3.4], [0.8, 4.6], [1.0, 5.6], [0.7, 6.6], [0, 6.9]].map(([x, y]) => new THREE.Vector2(x, y)), 14), kit.mat(0xffffff));
  pin.position.set(-22, 7.6, 0); pin.scale.setScalar(1.5); pin.castShadow = true; alley.add(pin);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.5, 14), kit.mat(0xe8402f)); stripe.position.set(-22, 7.6 + 5.0 * 1.5, 0); stripe.scale.setScalar(1.5); alley.add(stripe);
  const lblMax = kit.label(scene, '2 FLOORS MAX', [0, 19, 0], 7.5); lblMax.visible = false;

  const boxMat = kit.mat(0xf2f0ea, { unique: true, transparent: true });
  const box = kit.box(scene, [110, 10, 50], 0, [0, 0, 0], { material: boxMat });
  const boxWin = kit.box(scene, [110.2, 1.4, 50.2], 0x6d8ea8, [0, 3.2, 0], { roughness: 0.3 });
  const boxWin2 = kit.box(scene, [110.2, 1.4, 50.2], 0x6d8ea8, [0, 7.4, 0], { roughness: 0.3 });

  // S3: eleven galleries + a 350-seat theatre that don't fit
  const rooms = [], roomCols = [0xf2b632, 0x6cc3a0, 0x4f8fd6, 0xe86a5c, 0x9b7fd1, 0xf29f7a, 0x86c26a, 0x5fb8c9, 0xd982b5, 0xc9a36b, 0x7fa0e8];
  const roomPos = [[-40, 0, -12], [-14, 0, -12], [12, 0, -12], [38, 0, -12], [-40, 0, 12], [-14, 0, 12], [12, 0, 12], [38, 0, 12], [-28, 10, 0], [0, 10, 0], [24, 10, 2]];
  roomPos.forEach((p, i) => { const r = kit.box(scene, [23, 8.6, 21], roomCols[i], p); r.visible = false; rooms.push(r); });
  const seatsG = new THREE.Group(); scene.add(seatsG); seatsG.position.set(60, 0, 0);
  const seatList = [];
  for (let row = 0; row < 14; row++) { kit.box(seatsG, [1.4, 0.6 * row + 0.6, 26], 0x9aa1a8, [row * 1.4, 0, 0]); for (let s = 0; s < 25; s++) seatList.push({ p: [row * 1.4, 0.6 * row + 0.6, -12 + s * 1.0], s: [0.8, 0.8, 0.7] }); }
  const seats = instBoxes(seatsG, kit.mat(0xd8473a), seatList); seatsG.visible = false;
  const lbl11 = kit.label(scene, '11 GALLERIES', [-14, 29, 0], 5); lbl11.visible = false;
  const lbl350 = kit.label(scene, '350 SEATS', [72, 17, 0], 6); lbl350.visible = false;

  // S4-S5: height gauge + glass envelope above the solid limit
  const gauge = new THREE.Group(); scene.add(gauge); gauge.position.set(-72, 0, 30);
  kit.box(gauge, [3, 10, 3], 0xf2f0ea, [0, 0, 0]);
  const gGlass = kit.box(gauge, [3, 36, 3], 0, [0, 10, 0], { material: new THREE.MeshStandardMaterial({ color: 0x7fc4ec, transparent: true, opacity: 0.6, emissive: 0x3aa0e0, emissiveIntensity: 0.4 }) });
  kit.box(gauge, [6, 0.5, 6], 0xe8402f, [0, 10, 0]);
  gauge.visible = false;
  const env = kit.box(scene, [110, 36, 50], 0, [0, 10, 0], { material: new THREE.MeshStandardMaterial({ color: 0x9fd3f2, transparent: true, opacity: 0.32, emissive: 0x3aa0e0, emissiveIntensity: 0.25, depthWrite: false }) });
  env.visible = false;
  const lblSolid = kit.label(scene, 'SOLID', [-72, 5, 37], 4); lblSolid.visible = false;
  const lblGlass = kit.label(scene, 'GLASS', [-72, 36, 37], 5, { color: '#bfe8ff' }); lblGlass.visible = false;

  // ---------------- the icebergs (white blocks) ----------------
  // [x, z, w, d, h, rotY, tiltX, tiltZ]
  const ICE = [[-48, -4, 22, 24, 14, 0.08, 0.12, -0.05], [-26, 4, 20, 22, 22, -0.12, -0.1, 0.08], [-6, -6, 24, 20, 28, 0.05, 0.08, 0.1], [16, 4, 18, 24, 18, 0.18, -0.12, -0.06],
    [36, -4, 22, 22, 24, -0.1, 0.1, -0.08], [54, 4, 16, 18, 12, 0.12, 0, 0], [-30, -14, 16, 10, 10, 0.25, -0.08, 0], [20, -14, 18, 10, 12, -0.2, 0.1, 0], [0, 12, 22, 14, 16, 0.1, -0.06, 0.08], [44, 14, 12, 10, 9, 0, 0.12, 0]];
  const iceMat = kit.mat(0xf3f1ec, { unique: true, emissive: 0xff5a1f, emissiveIntensity: 0 });
  const dTex = ductalTexture(); dTex.repeat.set(3, 2);
  const skinMat = new THREE.MeshStandardMaterial({ map: dTex, roughness: 0.75, emissive: 0xff5a1f, emissiveIntensity: 0 });
  const ices = ICE.map(([x, z, w, d, h, r, tx, tz], i) => {
    const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
    const p = g.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) > 0.5) p.setY(k, 1 + tx * p.getX(k) * 2 + tz * p.getZ(k) * 2);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, iceMat); m.castShadow = m.receiveShadow = true; m.position.set(x, 0, z); m.rotation.y = r; m.scale.set(w, h, d); m.visible = false; scene.add(m);
    const sk = new THREE.Mesh(g, skinMat); sk.castShadow = false; sk.receiveShadow = true; sk.position.set(x, 0, z); sk.rotation.y = r; sk.scale.set(w + 0.25, h + 0.15, d + 0.25); sk.visible = false; scene.add(sk);
    const roof = h * (1 + Math.abs(tx) + Math.abs(tz));
    return { m, sk, x, z, w, d, h, r, roof, top: (lx, lz) => h * (1 + tx * lx / w * 2 + tz * lz / d * 2) };
  });
  // terrace people on two roofs
  const roofPeople = [];
  [[1, -3, 2], [1, 3, -2], [3, -2, 4], [3, 2, -4], [8, -4, 1], [8, 4, 2]].forEach(([k, dx, dz]) => { const c = ices[k]; const p = kit.person(scene, [c.x + dx, c.top(dx, dz), c.z + dz]); p.visible = false; roofPeople.push(p); });

  // ---------------- the 12 glass sails ----------------
  // [x, z, phi (outward dir), w, y0, h, lean, bulge]
  const SAILS = [[-48, -27, Math.PI + 0.12, 40, 3, 24, 0.22, 3], [-18, -29, Math.PI - 0.05, 42, 6, 32, 0.26, 3.5], [14, -28, Math.PI + 0.06, 40, 8, 32, 0.24, 3.5], [44, -26, Math.PI - 0.14, 36, 5, 26, 0.22, 3],
    [-46, 27, -0.1, 38, 4, 22, 0.22, 3], [-14, 29, 0.04, 42, 8, 30, 0.26, 3.5], [18, 28, -0.06, 40, 9, 28, 0.24, 3.5], [46, 26, 0.14, 34, 3, 22, 0.2, 3],
    [-68, 0, -Math.PI / 2, 36, 2, 22, 0.2, 3], [68, 2, Math.PI / 2, 32, 2, 20, 0.2, 3], [-6, -4, Math.PI * 0.92, 34, 24, 22, 0.34, 4], [22, 6, 0.25, 30, 20, 20, 0.32, 4]];
  const paneTex = paneTexture(), fritTex = fritTexture();
  const clearMat = new THREE.MeshStandardMaterial({ map: paneTex, vertexColors: true, transparent: true, opacity: 0.5, roughness: 0.12, metalness: 0.35, side: THREE.DoubleSide, depthWrite: false });
  const fritMat = new THREE.MeshStandardMaterial({ map: fritTex, vertexColors: true, transparent: true, opacity: 0.8, roughness: 0.3, metalness: 0.15, side: THREE.DoubleSide, depthWrite: false, emissive: 0xffffff, emissiveIntensity: 0.08 });
  const rS = rng(12), NU = 10, NV = 7;
  const sails = SAILS.map(([x, z, phi, w, y0, h, lean, bulge], i) => {
    const outer = new THREE.Group(); outer.position.set(x, y0, z); outer.rotation.y = phi; scene.add(outer);
    const inner = new THREE.Group(); outer.add(inner);
    const fn = sailFn({ w, h, lean, bulge, twist: i % 2 ? 0.15 : -0.15 });
    const { geo, cells } = sailGeo(fn, NU, NV, rS);
    const mesh = new THREE.Mesh(geo, clearMat); mesh.renderOrder = 2; inner.add(mesh);
    const edge = kit.mat(0xdfe4e8, { metalness: 0.4, roughness: 0.4 });
    for (let k = 0; k < NU; k++) kit.rod(inner, fn(k / NU, 1).toArray(), fn((k + 1) / NU, 1).toArray(), 0.18, 0, { material: edge });
    outer.visible = false;
    return { outer, inner, mesh, geo, cells, fn, x, z, phi, w, y0, h, order: cells.map(() => rS()) };
  });
  scene.updateMatrixWorld(true);
  const sailPt = (s, u, v) => s.inner.localToWorld(s.fn(u, v).clone());
  const sailTop = sailPt(sails[10], 0.5, 1);

  // tripods: timber + steel struts from the icebergs out to each sail
  const tripods = [], timber = kit.mat(0xb98a55), steel = kit.mat(0x9aa3ab, { metalness: 0.5, roughness: 0.4 });
  sails.forEach((s, i) => [0.28, 0.72].forEach((u, n) => {
    const A = sailPt(s, u, 0.55), dir = V3(-A.x, 0, -A.z).normalize(), Bp = A.clone().addScaledVector(dir, 9); Bp.y = Math.max(0.2, A.y - 13);
    tripods.push({ m: kit.rod(scene, Bp.toArray(), A.toArray(), 0.42, 0, { material: timber, shadow: true }), i, n });
    const A2 = sailPt(s, u + (n ? -0.1 : 0.1), 0.4);
    tripods.push({ m: kit.rod(scene, Bp.toArray(), A2.toArray(), 0.22, 0, { material: steel }), i, n });
  }));
  tripods.forEach(tp => (tp.m.visible = false));

  // S8 counter, S7 sails counter
  const lblSails = liveLabel(scene, [0, 62, 0], 9, { maxChars: 8 }); lblSails.visible = false;
  const focus8 = sails[1], f8top = sailPt(focus8, 0.5, 1);
  const cnt3584 = liveLabel(scene, [f8top.x, f8top.y + 5, f8top.z], 6, { maxChars: 6 }); cnt3584.visible = false;

  // S12 best-fit cylinders on the south sail
  const focus12 = sails[5], wireMat = new THREE.MeshBasicMaterial({ color: 0x2fe0ff, wireframe: true, transparent: true, opacity: 0.95, fog: false });
  const wires = [];
  [[2, 2], [4, 3], [6, 2], [3, 4], [5, 5], [7, 4], [1, 3], [8, 3]].forEach(([i, j], n) => {
    const k = j * NU + i, c = focus12.cells[k], R = 7, hc = focus12.h / NV * 1.05;
    const g = new THREE.CylinderGeometry(R, R, hc, 18, 3, true, -0.32, 0.64);
    const m = new THREE.Mesh(g, wireMat); m.renderOrder = 5;
    m.userData = { home: c.c.clone().add(V3(0, 0, -R + 0.25)), k, n }; m.visible = false; focus12.inner.add(m); wires.push(m);
  });
  const lblFit = kit.label(scene, 'BEST-FIT CURVE', [0, 0, 0], 3.2, { color: '#bff4ff' }); lblFit.visible = false;
  { const p = sailPt(focus12, 0.5, 0.8); lblFit.position.set(p.x, p.y, p.z + 6); }

  // S13-S14 heat: sun beams + thermometer + hot visitors
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffd25a, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const beams = [];
  sails.slice(0, 8).forEach((s, i) => { const A = sailPt(s, 0.5, 0.6); const B2 = A.clone().add(V3(60, 110, 70)); const m = kit.rod(scene, B2.toArray(), A.toArray(), 1.4, 0, { material: beamMat }); m.visible = false; beams.push(m); });
  const thermo = new THREE.Group(); scene.add(thermo); thermo.position.set(84, 0, 60); thermo.scale.setScalar(1.6);
  kit.box(thermo, [2.2, 15, 2.2], 0xffffff, [0, 0, 0]);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(2, 16, 12), kit.mat(0xe8402f)); bulb.position.y = 1.2; thermo.add(bulb);
  const merc = kit.box(thermo, [1.0, 1, 1.0], 0xe8402f, [0, 0, 1.15]);
  for (let y = 3; y < 15; y += 2) kit.box(thermo, [0.9, 0.2, 0.3], 0x333333, [-0.7, y, 1.15]);
  thermo.visible = false;
  const hotPeople = kit.crowd(scene, 8, [70, 56, 80, 68], 0, 13); hotPeople.forEach(p => (p.visible = false));
  const hot = kit.bubble(scene, 'So hot!', [72, 2.6, 62], 4.2); hot.visible = false;

  // S16 counter + tripod label
  const cnt19 = liveLabel(scene, [0, 0, 0], 5.5, { maxChars: 7 }); cnt19.visible = false;
  const lblTri = kit.label(scene, 'TIMBER + STEEL', [0, 0, 0], 4); lblTri.visible = false;

  // ---------------- glass workshop (S9-S11) ----------------
  const ws = new THREE.Group(); ws.position.copy(WS); scene.add(ws);
  kit.box(ws, [70, 0.3, 80], 0xcfc9bd, [0, 0, -5]);
  const shed = new THREE.Group(); ws.add(shed);
  kit.box(shed, [70, 0.6, 2], 0x9aa1a8, [0, 14, -46]); kit.box(shed, [70, 14, 0.6], 0xb8bec4, [0, 0, -46]);
  const moulds = [], mouldPanels = [], tags = [];
  const bentPlane = (w, d, bend) => { const g = new THREE.PlaneGeometry(w, d, 16, 1); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, bend * Math.pow(p.getX(i) / (w / 2), 2)); g.computeVertexNormals(); return g; };
  const pGlass = new THREE.MeshStandardMaterial({ color: 0xbfe0ee, transparent: true, opacity: 0.75, roughness: 0.1, metalness: 0.3, side: THREE.DoubleSide });
  for (let i = 0; i < 5; i++) {
    const x = -16 + i * 8, mg = new THREE.Group(); mg.position.set(x, 0, 0); ws.add(mg);
    kit.box(mg, [6, 2.2, 4.4], 0x4b5359, [0, 0, 0], { metalness: 0.5, roughness: 0.4 });
    const cv = 0.3 + (i % 3) * 0.3;
    const top = new THREE.Mesh(bentPlane(6, 4.4, cv), kit.mat(0x6b747b, { metalness: 0.6 })); top.position.y = 2.25; mg.add(top);
    const halves = [-1, 1].map(s => { const h2 = new THREE.Mesh(bentPlane(2.9, 4.2, cv * 0.5), pGlass); h2.geometry.translate(s * 1.45, 0, 0); h2.position.y = 2.45; mg.add(h2); return h2; });
    mouldPanels.push(halves); moulds.push(mg);
    if (i % 2 === 0) { const tg = kit.label(ws, '€€€', [x, 5.4, 0], 2.2, { color: '#ffe066' }); tg.visible = false; tags.push(tg); }
  }
  const lblWeak = kit.label(ws, 'TOO WEAK', [0, 9.4, 0], 2.4, { color: '#ff6a55', stroke: '#ffffff' }); lblWeak.visible = false;
  const wsWorkers = kit.crowd(ws, 6, [-20, 4, 20, 8], 0, 17);
  // oven + rollers
  const OZ = -28, oven = new THREE.Group(); oven.position.set(-15, 0, OZ); ws.add(oven);
  kit.box(oven, [10, 6.5, 9], 0x3d4246, [0, 0, 0]);
  kit.box(oven, [10.4, 0.6, 9.4], 0x2a2e31, [0, 6.5, 0]);
  const glow = kit.box(oven, [0.3, 4.6, 7.4], 0, [5.05, 0.8, 0], { unique: true, material: kit.mat(0xff8a2b, { unique: true, emissive: 0xff6a10, emissiveIntensity: 1.6 }) });
  const door = kit.box(oven, [0.5, 5.2, 8.2], 0x5b6166, [5.35, 0.6, 0]);
  const rollers = [];
  for (let k = 0; k < 17; k++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 7.4, 10), kit.mat(0x9aa3ab, { metalness: 0.6 })); r.rotation.x = Math.PI / 2; r.position.set(-9 + k * 1.4, 1.5, OZ); r.castShadow = true; ws.add(r); rollers.push(r); }
  kit.box(ws, [24, 1.1, 8], 0x5b6166, [2.2, 0, OZ]);
  for (const x of [-4, 6]) for (const z of [-3.8, 3.8]) kit.box(ws, [0.4, 6.4, 0.4], 0x5b6166, [x, 0, OZ + z]);
  kit.box(ws, [11, 0.6, 8], 0x7d848b, [1, 6.4, OZ]);
  const sheetGeo = new THREE.PlaneGeometry(6, 6.6, 2, 24); sheetGeo.rotateX(-Math.PI / 2);
  const sheet0 = Float32Array.from(sheetGeo.attributes.position.array);
  const sheetMat = new THREE.MeshStandardMaterial({ color: 0xbfe0ee, transparent: true, opacity: 0.85, roughness: 0.1, metalness: 0.2, emissive: 0xff7a1a, emissiveIntensity: 1.4, side: THREE.DoubleSide });
  const sheet = new THREE.Mesh(sheetGeo, sheetMat); sheet.position.set(-15, 2.0, OZ); ws.add(sheet);
  const jets = [];
  for (let k = 0; k < 30; k++) { const j = kit.box(ws, [0.14, 1.3, 0.14], 0xe8f6ff, [0, 0, 0], { unique: true, material: new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.8 }) }); j.visible = false; jets.push({ j, x: -3.5 + (k % 10) * 0.95, z: OZ - 2.6 + Math.floor(k / 10) * 2.6, ph: (k * 0.37) % 1 }); }
  const lblOven = kit.label(ws, 'NEW OVEN', [-15, 10.5, OZ], 2.6); lblOven.visible = false;
  const lblTough = kit.label(ws, 'AIR-TOUGHENED', [1, 8.6, OZ], 2.0, { color: '#bfe8ff' }); lblTough.visible = false;

  // ---------------- water garden cascade (S18) ----------------
  const casc = [], CX0 = B.x1;
  for (let k = 0; k < 5; k++) {
    const x = CX0 + 3.5 + k * 7, top = 0.9 * (k + 1);
    kit.box(scene, [7, top, 34], 0xc9c4ba, [x, 0, BCZ]);
    const wS = kit.box(scene, [6.6, 0.12, 33], 0, [x, top, BCZ], { material: kit.mat(P.water, { roughness: 0.35, metalness: 0.1 }) });
    const fall = kit.box(scene, [0.25, 1, 33], 0, [x - 3.55, 0, BCZ], { unique: true, material: new THREE.MeshStandardMaterial({ color: 0xe6f4fb, transparent: true, opacity: 0.85, emissive: 0xbfe6f7, emissiveIntensity: 0.3 }) });
    wS.visible = false; fall.visible = false; casc.push({ wS, fall, top, k, x });
  }
  const fountains = [];
  for (let k = 0; k < 14; k++) { const fx = B.x0 + 14 + (k % 7) * 21, fz = B.z0 + 18 + Math.floor(k / 7) * 24; const m = kit.box(scene, [0.5, 1, 0.5], 0, [fx, 0, fz], { material: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdff4ff, emissiveIntensity: 0.5, transparent: true, opacity: 0.85 }) }); m.castShadow = false; m.visible = false;
    const cap = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 0), m.material); cap.visible = false; scene.add(cap); fountains.push({ m, cap, fx, fz, ph: k * 0.7 }); }
  const kids = kit.crowd(scene, 14, [-60, 98, 60, 104], 0, 23);
  const lbl55 = kit.label(scene, '55 YEARS', [12, 31, 18], 6.5); lbl55.visible = false;
  const lblCity = kit.label(scene, '→ CITY OF PARIS', [12, 19, 18], 4.5); lblCity.visible = false;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const mirrorGus = kit.pigeon(scene, 1.6); mirrorGus.visible = false;
  const gi = ices[5];
  const PX = 60.2, GY = gi.top(0, -2);                       // pane x, roof height near the pane
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.4), new THREE.MeshStandardMaterial({ map: paneTex, color: 0xcfe6f2, transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  pane.rotation.y = Math.PI / 2; pane.position.set(PX, GY + 2.2, gi.z - 2); pane.renderOrder = 3; scene.add(pane); pane.visible = false;
  const b1 = kit.bubble(scene, 'Back off!', [0, 0, 0], 1.15); b1.visible = false;
  const b2 = kit.bubble(scene, 'No, YOU!', [0, 0, 0], 1.15); b2.visible = false;
  const next = kit.bubble(scene, 'Next?', [sailTop.x + 1, sailTop.y + 3, sailTop.z], 2.2); next.visible = false;

  // titles
  const title = kit.label(scene, 'FONDATION LOUIS VUITTON', [0, 80, 0], 13); title.visible = false;
  const sub = kit.label(scene, 'Paris · Frank Gehry · 2014', [0, 58, 0], 7.5); sub.visible = false;


  // ---------------- timeline ----------------
  const NC = sails.length * NU * NV;
  let flashDirty = false;
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    const inWs = t >= T0(9) && t < T0(12);
    sun.target.position.set(inWs ? WS.x : 0, 0, inWs ? WS.z : 0);
    sun.position.set(sun.target.position.x + 120 + 120 * prog(t, T0(19) - 0.3, 1.6), sun.position.y, sun.target.position.z + 140);

    // S0-S1 alley sinks, box rises
    const sink = prog(t, T0(1) + 0.1, 1.1, ease.in);
    alley.visible = t < T0(1) + 1.3; alley.position.y = -8 * sink;
    show(lblMax, t, Math.max(0.9, (at(/^two/i) ?? 3.6) - 0.5), T0(1));
    const rise = prog(t, T0(1) + 0.9, 1.4, ease.back);
    const boxOn = t >= T0(1) + 0.9 && t < T0(6) + 0.4;
    [box, boxWin, boxWin2].forEach(o => { o.visible = boxOn; o.scale.y = Math.max(0.001, rise); });
    boxWin.position.y = 3.2 * rise; boxWin2.position.y = 7.4 * rise;
    // S3 x-ray
    const xr = t >= T0(3) && t < T0(4) + 0.3 ? prog(t, T0(3), 0.5) : 0;
    boxMat.opacity = 1 - 0.78 * xr; boxMat.depthWrite = xr < 0.5; boxWin.visible = boxWin2.visible = boxOn && xr < 0.4;
    const t11 = at(/^11|^eleven/i, T0(3)) ?? T0(3) + 0.8, t350 = at(/^350|^three/i, T0(3)) ?? T0(3) + 2;
    rooms.forEach((r, i) => { vis(r, t, t11 - 0.1 + i * 0.16, T0(4) + 0.3); if (r.visible) kit.popScale(r, prog(t, t11 - 0.1 + i * 0.16, 0.4, ease.back)); });
    seatsG.visible = t >= t350 - 0.2 && t < T0(4) + 0.3; seats.count = Math.floor(350 * prog(t, t350 - 0.2, 1.4, ease.out));
    show(lbl11, t, t11, T0(4)); show(lbl350, t, t350, T0(4));
    // S4-S5 gauge + glass envelope; box shakes on the twist
    gauge.visible = t >= T0(4) && t < T0(6);
    const shake = t >= T0(4) && t < T1(4) ? Math.sin(t * 60) * 0.5 * (1 - prog(t, T0(4), D(4))) : 0;
    box.position.x = shake;
    const envK = prog(t, T0(5) + 0.6, 2.0, ease.out);
    gGlass.scale.y = Math.max(0.001, prog(t, T0(4) + 0.3, 1.2, ease.out));
    env.visible = t >= T0(5) + 0.6 && t < T0(6) + 0.6; env.scale.y = Math.max(0.001, envK); env.material.opacity = 0.32 * (1 - prog(t, T0(6), 0.6));
    show(lblSolid, t, T0(4) + 0.2, T0(6)); show(lblGlass, t, T0(5) + 1.2, T0(6));

    // S6 icebergs grow out of the box
    ices.forEach((c, i) => {
      const k = prog(t, T0(6) + 0.3 + i * 0.22, 0.9, ease.back);
      c.m.visible = t >= T0(6) + 0.3 + i * 0.22;
      const y0 = Math.min(1, 10 / c.h);
      c.m.scale.set(c.w * (0.85 + 0.15 * k), c.h * Math.max(0.01, lerp(y0, 1, k)), c.d * (0.85 + 0.15 * k));
      const kd = prog(t, T0(6) + 0.3 + i * 0.22, 0.75, ease.in);
      c.m.position.set(lerp(c.x * 0.3, c.x, kd), 38 * (1 - kd), lerp(c.z * 0.3, c.z, kd));
      c.m.rotation.y = lerp(0, c.r, k) + (1 - kd) * 1.2 * Math.sin(i + 1);
      const sk = prog(t, T0(15) + 0.4 + i * 0.45, 1.1, ease.out);
      c.sk.visible = sk > 0.001; c.sk.scale.y = (c.h + 0.15) * Math.max(0.001, sk);
    });
    roofPeople.forEach(p => (p.visible = t >= T0(13)));
    { const u = clamp((t - T0(15)) / (T0(17) - T0(15))), x = lerp(-112, 78, u); cnt19.position.set(x + 34, 24, -12); lblTri.position.set(x + 34, 22, -12); }

    // S7 sails swing up
    let risen = 0;
    sails.forEach((s, i) => {
      const t0 = T0(7) + 0.25 + i * 0.26, k = prog(t, t0, 0.85, ease.back);
      s.outer.visible = t >= t0;
      s.inner.rotation.x = (1 - k) * Math.PI / 2 * 0.95; s.inner.scale.setScalar(Math.max(0.01, 0.35 + 0.65 * k));
      if (k > 0.6) risen++;
      const fT = T0(14) + 0.35 + i * 0.22;
      s.mesh.material = t >= fT ? fritMat : clearMat;
    });
    show(lblSails, t, T0(7) + 0.3, T0(8)); if (lblSails.visible) lblSails.userData.set(`${risen} SAILS`);
    // S8 every panel flashes once (all different), counter to 3,584
    const fl = t >= T0(8) && t < T1(8) + 0.4;
    if (fl || flashDirty) {
      sails.forEach((s, si) => {
        s.cells.forEach((c, k) => {
          const tk = T0(8) + 0.4 + (si === 1 ? s.order[k] * 0.45 : s.order[k]) * (D(8) - 1.4);
          const f = fl ? Math.max(0, 1 - Math.abs(t - tk) / 0.35) : 0;
          setCellColor(s.geo, k, c.base[0] + 1.2 * f, c.base[1] + 1.1 * f, c.base[2] + 0.6 * f);
        });
        s.geo.attributes.color.needsUpdate = true;
      });
      flashDirty = fl;
    }
    show(cnt3584, t, T0(8) + 0.3, T0(9)); if (cnt3584.visible) cnt3584.userData.set(Math.round(3584 * prog(t, T0(8) + 0.3, D(8) - 1.2, ease.out)).toLocaleString('en-US'));

    // S9 moulds: price tags pop, then the middle panel cracks
    tags.forEach((g, i) => show(g, t, T0(9) + 0.4 + i * 0.4, T0(9) + 2.6));
    const crack = prog(t, T0(9) + 2.6, 0.7, ease.out);
    mouldPanels.forEach((hs, i) => hs.forEach((h2, s) => { const on2 = i === 2 && crack > 0; h2.rotation.z = on2 ? (s ? -1 : 1) * 0.5 * crack : 0; h2.position.y = 2.45 + (on2 ? 0.8 * Math.sin(crack * Math.PI) : 0); h2.position.x = on2 ? (s ? 1 : -1) * 1.2 * crack : 0; }));
    show(lblWeak, t, T0(9) + 2.7, T0(10));
    wsWorkers.forEach((p, n) => (p.position.x = -20 + ((n * 7 + t * 1.5) % 40)));
    // S10-S11 oven: door opens, sheet rolls out, bends, air jets toughen it
    door.position.y = 0.6 + 5.6 * prog(t, T0(10) + 0.1, 0.6, ease.out);
    glow.material.emissiveIntensity = 1.4 + 0.4 * Math.sin(t * 9);
    rollers.forEach(r => (r.rotation.y = 0, r.rotation.z = 0, r.rotation.x = Math.PI / 2, r.rotateY(t * 3)));
    const roll = prog(t, T0(11) + 0.1, 1.7, ease.inOut), bend = prog(t, T0(11) + 1.5, 1.2, ease.inOut), cool = prog(t, T0(11) + 2.4, 1.8);
    sheet.position.x = lerp(-15, 1.5, roll); sheet.position.y = 2.0;
    { const a = sheetGeo.attributes.position.array; for (let q = 0; q < a.length; q += 3) { const z = sheet0[q + 2]; a[q + 1] = 0.9 * bend * (1 - Math.pow(z / 3.3, 2)) * 2.2; } sheetGeo.attributes.position.needsUpdate = true; sheetGeo.computeVertexNormals(); }
    sheetMat.emissiveIntensity = 1.4 * (1 - cool); sheetMat.color.setRGB(lerp(1, 0.75, cool), lerp(0.55, 0.88, cool), lerp(0.25, 0.93, cool));
    jets.forEach(o => { const on2 = t >= T0(11) + 2.3 && t < T0(12); o.j.visible = on2; if (on2) { const u = ((t - T0(11)) * 2.2 + o.ph) % 1; o.j.position.set(o.x, lerp(5.8, 3.2, u), o.z); o.j.material.opacity = 0.9 * (1 - u); } });
    show(lblOven, t, T0(10) + 0.2, T0(11) + 2.4); show(lblTough, t, T0(11) + 2.6, T0(12));

    // S12 best-fit cylinders snap onto panels
    wires.forEach((m, n) => {
      const t0 = T0(12) + 0.4 + n * 0.32, k = prog(t, t0, 0.5, ease.out);
      m.visible = t >= t0 && t < T0(13);
      m.position.copy(m.userData.home).add(V3(0, 0, 9 * (1 - k)));
      m.scale.setScalar(1 + 0.6 * (1 - k));
    });
    show(lblFit, t, T0(12) + 0.6, T0(13));
    const hl = t >= T0(12) && t < T0(13);
    if (hl || focus12.userData?.hl) {
      wires.forEach((m, n) => { const c = focus12.cells[m.userData.k], on2 = hl && t >= T0(12) + 0.9 + n * 0.32; setCellColor(focus12.geo, m.userData.k, on2 ? 0.35 : c.base[0], on2 ? 1.0 : c.base[1], on2 ? 1.0 : c.base[2]); });
      focus12.geo.attributes.color.needsUpdate = true; focus12.userData = { hl };
    }

    // S13-S14 heat then frit
    const heat = prog(t, T0(13) + 0.2, 1.4) * (1 - prog(t, T0(14) + 0.8, 2.0));
    beams.forEach((m, i) => { m.visible = t >= T0(13) && t < T0(15); });
    beamMat.opacity = 0.42 * prog(t, T0(13), 0.6) * (1 - 0.8 * prog(t, T0(14) + 0.5, 2.5));
    iceMat.emissiveIntensity = 0.42 * heat; skinMat.emissiveIntensity = 0.42 * heat;
    thermo.visible = t >= T0(13) && t < T0(15);
    const lvl = 2 + 11 * heat; merc.scale.y = lvl; merc.position.y = 1.2;
    hotPeople.forEach((p, n) => { p.visible = t >= T0(13) && t < T0(15); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = x0 + Math.sin(t * 7 + n) * 0.4 * heat; p.position.y = Math.abs(Math.sin(t * 10 + n)) * 0.25 * heat; });
    show(hot, t, T0(13) + 1.0, T0(14) + 1.2);

    // S16 counters + tripods
    show(cnt19, t, T0(16) + 0.2, T0(16) + D(16) * 0.55); if (cnt19.visible) cnt19.userData.set(Math.round(19000 * prog(t, T0(16) + 0.2, D(16) * 0.45, ease.out)).toLocaleString('en-US'));
    tripods.forEach(tp => { const k = prog(t, T0(16) + D(16) * 0.45 + tp.i * 0.16 + tp.n * 0.1, 0.7, ease.out); kit.growRod(tp.m, t >= T0(16) + D(16) * 0.45 ? k : 0); });
    show(lblTri, t, T0(16) + D(16) * 0.58, T0(17));

    // S17 Gus vs his reflection
    let gOn = false;
    if (t >= T0(2) - 0.3 && t < T0(3)) {
      gOn = true; const k = prog(t, T0(2) - 0.3, 1.0, ease.out);
      gus.position.set(lerp(70, 34, k), 10 + lerp(16, 0, k), lerp(40, 12, k)); gus.rotation.y = Math.PI * 0.85; gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(17) && t < T0(18)) {
      gOn = true; const k = prog(t, T0(17), 1.0, ease.out);
      const lunge = t > T0(17) + 1.0 ? Math.max(0, Math.sin((t - T0(17)) * 7)) * 1.1 : 0;
      const gx = lerp(44, PX - 2.6, k) + lunge, gy = GY + lerp(10, 0, k) + (lunge > 0.8 ? 0.25 : 0);
      gus.position.set(gx, gy, gi.z - 2 + lerp(14, 0, k)); gus.rotation.y = 0; gus.userData.flap(t, k < 0.98 || lunge > 0.9);
      mirrorGus.visible = k > 0.05; mirrorGus.position.set(2 * PX - gx, gy, gi.z - 2 + lerp(14, 0, k)); mirrorGus.rotation.y = Math.PI; mirrorGus.userData.flap(t, k < 0.98 || lunge > 0.9);
    } else if (t >= T0(19) + 0.6) {
      gOn = true; const k = prog(t, T0(19) + 0.6, 1.6, ease.out);
      gus.position.set(sailTop.x + lerp(-30, 0, k), sailTop.y + 0.1 + lerp(22, 0, k), sailTop.z + lerp(26, 0, k)); gus.rotation.y = 0.6 + Math.sin(t * 2) * 0.15 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn; if (!(t >= T0(17) && t < T0(18))) mirrorGus.visible = false;
    pane.visible = t >= T0(16) ;
    b1.position.set(PX - 3.4, GY + 3.2, gi.z - 2); b2.position.set(PX + 2.4, GY + 5.6, gi.z - 2);
    show(b1, t, T0(17) + 1.2, T0(18)); show(b2, t, T0(17) + 2.4, T0(18));
    show(next, t, T0(20) + 0.6, 1e9);

    // S18 water garden floods, cascade runs
    lid.visible = t < T0(18) + 0.2;
    water.visible = t >= T0(18) + 0.2; water.position.y = lerp(B.y + 0.1, -0.35, prog(t, T0(18) + 0.2, 2.4, ease.out));
    casc.forEach(c => {
      const t0 = T0(18) + 0.3 + (4 - c.k) * 0.35;
      c.wS.visible = t >= t0; if (c.wS.visible) c.wS.scale.set(1, 1, Math.max(0.01, prog(t, t0, 0.5)));
      const f = prog(t, t0 + 0.3, 0.5);
      const bottom = c.k === 0 ? water.position.y : casc[c.k - 1].top;
      c.fall.visible = f > 0.001 && t >= T0(18); c.fall.scale.y = Math.max(0.01, (c.top - bottom) * f); c.fall.position.y = c.top - (c.top - bottom) * f;
      c.fall.material.opacity = 0.7 + 0.2 * Math.sin(t * 13 + c.k);
    });
    show(lbl55, t, (at(/^55|^fifty/i, T0(18)) ?? T0(18) + 3) - 0.1, T0(19));
    show(lblCity, t, (at(/^Paris/i, T0(18)) ?? T1(18) - 1) - 0.4, T0(19));
    fountains.forEach(f => { const k = prog(t, T0(18) + 0.9 + f.ph * 0.08, 0.6, ease.out); f.m.visible = f.cap.visible = k > 0.01; const h = k * (4 + 2.5 * Math.sin(t * 6 + f.ph)); f.m.scale.y = Math.max(0.01, h); f.m.position.y = water.position.y; f.cap.position.set(f.fx, water.position.y + h, f.fz); f.cap.scale.setScalar(0.6 + 0.4 * Math.abs(Math.sin(t * 9 + f.ph))); });
    kids.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -60 + (((x0 + 60) + t * (1 + (n % 3) * 0.4)) % 120); });

    // titles
    show(title, t, T0(19) + 0.5, T1(19) - 1.0); show(sub, t, T0(19) + 1.0, T1(19) - 1.0);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.2, drift: 0.3 }));
  const pa = (k, dy = 0, side = 0) => { const p = pathA.clone().lerp(pathB, k); return [p.x + side * 0.57, dy, p.z + side * 0.82]; };
  const f8a = sailPt(focus8, 0.5, 0.5), f12a = sailPt(focus12, 0.5, 0.5);
  const O = WS;
  dir.add({ t0: 0, from: { pos: pa(0.06, 2.6, 1.5), look: [-60, 4, 30] }, to: { pos: pa(0.78, 5.5, 1.5), look: [0, 7, 0] }, ease: ease.linear, push: 0, drift: 0.22 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 125, radius2: 88, height: 42, height2: 22, a0: 0.8, a1: 0.12, lookY: 5 } })
    .add({ t0: T0(2) - 0.3, from: { pos: [72, 28, 62], look: [34, 10, 12] }, to: { pos: [46, 15, 30], look: [34, 10.5, 12] }, push: 0.05 })
    .add({ t0: T0(3), orbit: { center: [5, 0, 0], radius: 100, radius2: 72, height: 44, height2: 26, a0: -0.95, a1: -0.2, lookY: 9 } })
    .add({ t0: T0(4), from: { pos: [-175, 10, 125], look: [-50, 18, 10] }, to: { pos: [-95, 44, 95], look: [-30, 24, 10] }, drift: 0.4 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 112, radius2: 80, height: 40, height2: 22, a0: 1.6, a1: -0.6, lookY: 12 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 96, radius2: 72, height: 8, height2: 36, a0: 1.3, a1: -0.9, lookY: 20 }, push: 0 })
    .add({ t0: T0(8), from: { pos: [f8a.x - 70, 8, -100], look: [f8a.x, f8a.y, f8a.z] }, to: { pos: [f8a.x + 45, 30, -70], look: [f8a.x, f8a.y + 4, f8a.z] }, push: 0.06 })
    .add({ t0: T0(9), from: { pos: [O.x - 24, 5, O.z + 11], look: [O.x - 10, 3, O.z] }, to: { pos: [O.x + 20, 5, O.z + 10], look: [O.x + 10, 3, O.z] }, push: 0, drift: 0.12 })
    .add({ t0: T0(10), from: { pos: [O.x - 10, 6, O.z + OZ + 14], look: [O.x - 10, 3, O.z + OZ] }, to: { pos: [O.x + 14, 8, O.z + OZ + 11], look: [O.x + 1, 2.5, O.z + OZ] }, push: 0.04 })
    .add({ t0: T0(12), from: { pos: [f12a.x - 30, 12, 80], look: [f12a.x, f12a.y, f12a.z] }, to: { pos: [f12a.x + 8, 24, 62], look: [f12a.x, f12a.y + 2, f12a.z] }, push: 0.05 })
    .add({ t0: T0(13), orbit: { center: [20, 0, 25], radius: 100, radius2: 78, height: 12, height2: 30, a0: 1.25, a1: 0.5, lookY: 16 }, push: 0 })
    .add({ t0: T0(14), from: { pos: [-62, 9, 54], look: [-34, 15, 28] }, to: { pos: [42, 17, 52], look: [22, 17, 28] }, ease: ease.linear, push: 0, drift: 0.06 })
    .add({ t0: T0(15), from: { pos: [-112, 6.5, -23], look: [-74, 10, -14] }, to: { pos: [78, 9, -23.5], look: [112, 12, -8] }, ease: ease.linear, push: 0, drift: 0.04 })
    .add({ t0: T0(17), from: { pos: [PX - 10, GY + 5.5, gi.z + 13], look: [PX - 0.5, GY + 2, gi.z - 2] }, to: { pos: [PX - 4.5, GY + 3.2, gi.z + 7], look: [PX, GY + 2.3, gi.z - 2] }, push: 0, drift: 0.2 })
    .add({ t0: T0(18), from: { pos: [-50, 3, 106], look: [10, 10, 20] }, to: { pos: [30, 6, 66], look: [12, 14, 8] }, ease: ease.linear, push: 0, drift: 0.12 })
    .add({ t0: T0(19), from: { pos: [-100, 30, 140], look: [0, 34, 0] }, to: { pos: [sailTop.x - 9, sailTop.y + 5, sailTop.z + 10], look: [sailTop.x, sailTop.y + 1.2, sailTop.z] }, push: 0, drift: 0.3 });

  dir.punch([T0(2), T0(4), T0(10), T0(15), at(/^11|^eleven/i, T0(3)), at(/^350|^three/i, T0(3)), at(/^12|^twelve/i, T0(7)), at(/^3,?584|^three/i, T0(8)), at(/^19|^nineteen/i, T0(16)), at(/^55|^fifty/i, T0(18)), T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.9, T0(3) + 0.8, T0(7) + 0.3, T0(8) + 0.3, T0(9) + 0.4, T0(12) + 0.6, T0(16) + 0.2, T0(19) + 0.5, T0(17) + 1.2, T0(17) + 2.4].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(9) + 2.6, type: 'thud' }, { t: T0(4), type: 'ding' }, { t: T0(11) + 2.4, type: 'ding' }, { t: T0(14) + 0.3, type: 'ding' });

  // framing checks for close shots
  const occ = []; [...ices.map(c => c.m), ...sails.map(s => s.mesh)].forEach(m => occ.push(m));
  ices.forEach(c => { c.m.visible = true; c.m.scale.set(c.w, c.h, c.d); c.m.rotation.y = c.r; }); sails.forEach(s => { s.outer.visible = true; s.inner.rotation.x = 0; s.inner.scale.setScalar(1); });
  scene.updateMatrixWorld(true);
  const chk = (name, from, to, list = occ) => { if (!kit.isClear(list, from, to, 0.6)) console.error(`[fondation] blocked view: ${name}`); };
  chk('S17 gus', [PX - 4.5, GY + 3.2, gi.z + 7], [PX - 2.6, GY + 1, gi.z - 2], ices.map(c => c.m));
  chk('S20 top', [sailTop.x - 9, sailTop.y + 5, sailTop.z + 10], sailTop.toArray(), ices.map(c => c.m));
  chk('S15 corridor', [-112, 6.5, -23], [-74, 10, -14], ices.map(c => c.m));
  ices.forEach(c => (c.m.visible = false)); sails.forEach(s => (s.outer.visible = false));

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`fondation: ${ices.length} icebergs, ${sails.length} sails, ${NC} panes, ${tripods.length} struts, ${treeList.length} trees`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
