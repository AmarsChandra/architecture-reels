// Alhambra — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { Reflector } from '/node_modules/three/examples/jsm/objects/Reflector.js';
import { Y, R, G, H, RZ0, RZ1, DAM_X, yc, zc, channelPath, terrain, inst, unitBox, pyrGeo, arcadeGeo, laceTexture, tileTexture,
  lion, noria, muqarnas, jugCarrier, donkeyCart, withFollow, liveLabel, alongPath, pathLen } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  scene.fog.near = 500; scene.fog.far = 2600;

  // ---------------- terrain, river, city ----------------
  const colorFn = (c, y, slope, x, z) => {
    if (z > RZ0 - 1 && z < RZ1 + 1) return c.setHex(0x9c8f72);
    if (z >= -60 && z <= 40 && x > -240 && x < 160) return c.setHex(0xd8c39a);       // dusty plateau
    if (z > RZ1) return c.setHex(slope > 3 ? 0xc9b48c : 0xd6c7a2);
    if (z < -60) return c.setHex(0x8fae62);                                            // Alhambra woods (south)
    return c.setHex(slope > 6 ? 0xb99d6c : 0xb5a873);                                  // dry north slope
  };
  terrain(scene, [1600, 900], [200, 150], H, colorFn, [100, 30]);
  terrain(scene, [4200, 3200], [70, 60], (x, z) => (Math.abs(x - 100) < 790 && Math.abs(z - 30) < 440 ? -400 : H(x, z) - 0.5), (c, y) => c.setHex(y > 60 ? 0xc6b48a : 0xb8a878), [100, -200]);
  // river Darro: a tilted plane (surface rises upstream)
  const riv = new THREE.Mesh(new THREE.PlaneGeometry(1600, RZ1 - RZ0 - 2), kit.mat(0x5fa6c4, { roughness: 0.25, metalness: 0.1, unique: true }));
  riv.rotation.x = -Math.PI / 2; riv.updateMatrix(); riv.geometry.applyMatrix4(riv.matrix); riv.rotation.set(0, 0, 0);
  { const p = riv.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, R(p.getX(i) + 100) - 0.7); riv.geometry.computeVertexNormals(); }
  riv.position.set(100, 0, (RZ0 + RZ1) / 2); scene.add(riv);
  // road along the north bank
  const road = new THREE.Mesh(new THREE.PlaneGeometry(1600, 6), kit.mat(0x6d6a66, { unique: true }));
  road.rotation.x = -Math.PI / 2; road.updateMatrix(); road.geometry.applyMatrix4(road.matrix); road.rotation.set(0, 0, 0);
  { const p = road.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 100, z = p.getZ(i) + 147; p.setY(i, H(x, z) + 0.1); } }
  road.position.set(100, 0, 147); road.receiveShadow = true; scene.add(road);

  // Sierra Nevada
  const rM = rng(9);
  for (let n = 0; n < 9; n++) {
    const x = 200 + n * 170 + rM() * 80, z = -1500 - rM() * 400, h = 420 + rM() * 260, r = 320 + rM() * 140;
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), kit.mat(0x8f8a9a, { unique: true })); m.position.set(x, h / 2 - 20, z); scene.add(m);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.38, h * 0.38, 6), kit.mat(0xffffff)); cap.position.set(x, h - 20 - h * 0.19 + 1, z); scene.add(cap);
  }
  // Albaicin (north bank) + lower city (west): white houses, tile roofs
  const rH = rng(3), hw = [], hr = [];
  const addHouse = (x, z, s = 1) => {
    const y = H(x, z), w = (5 + rH() * 4) * s, d = (5 + rH() * 4) * s, h = 4 + rH() * 5, rot = rH() * 0.4;
    hw.push({ p: [x, y - 2, z], s: [w, h + 2, d], r: rot }); hr.push({ p: [x, y + h, z], s: [w * 1.45, 2.2, d * 1.45], r: rot });
  };
  for (let x = -460; x < 520; x += 9) for (let z = 156; z < 470; z += 9) if (rH() < 0.72) addHouse(x + rH() * 3, z + rH() * 3);
  for (let x = -700; x < -280; x += 10) for (let z = -360; z < 150; z += 10) if (rH() < 0.7 && !(z > RZ0 - 6 && z < RZ1 + 4)) addHouse(x + rH() * 3, z + rH() * 3);
  for (let x = -280; x < 300; x += 11) for (let z = -330; z < -190; z += 11) if (rH() < 0.6) addHouse(x + rH() * 3, z + rH() * 3);
  inst(scene, kit.mat(0xf3eee4, { unique: true }), hw, unitBox());
  inst(scene, kit.mat(0xc0643c, { unique: true }), hr, pyrGeo());

  // vegetation: olives on the dry north slope, woods to the south, cypresses
  const rT = rng(21), olv = [], trk = [], cyp = [], elm = [];
  const channelNear = (x, z) => x > 140 && Math.abs(z - zc(x)) < 6;
  const hookLane = (x, z) => { const ax = -175, az = 127, bx = -95, bz = 47, dx = bx - ax, dz = bz - az; const k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - ax - k * dx, z - az - k * dz) < 7; };
  for (let n = 0; n < 2600; n++) {
    const x = -260 + rT() * 860, z = 44 + rT() * (RZ0 - 48);
    if (channelNear(x, z) || hookLane(x, z) || (x > -82 && x < -58) || (x > 225 && x < 258 && z < 80)) continue;
    const y = H(x, z), s = 0.9 + rT() * 0.8;
    if (rT() < 0.12) cyp.push({ p: [x, y, z], s: [1.6 * s, 9 * s, 1.6 * s] });
    else { olv.push({ p: [x, y + 2.2 * s, z], s: [2.4 * s, 1.8 * s, 2.4 * s], r: rT() * 3 }); trk.push({ p: [x, y, z], s: [0.35, 2.2 * s, 0.35] }); }
  }
  for (let n = 0; n < 1500; n++) {
    const x = -240 + rT() * 520, z = -66 - rT() * 120, y = H(x, z), s = 1 + rT() * 0.9;
    elm.push({ p: [x, y + 4 * s, z], s: [3.6 * s, 3.4 * s, 3.6 * s], r: rT() * 3 }); trk.push({ p: [x, y, z], s: [0.5, 4 * s, 0.5] });
  }
  const coneGeo = new THREE.ConeGeometry(0.5, 1, 6); coneGeo.translate(0, 0.5, 0);
  const ico = new THREE.IcosahedronGeometry(1, 0);
  inst(scene, kit.mat(0x8a9a5b, { unique: true }), olv, ico);
  inst(scene, kit.mat(0x5f8f45, { unique: true }), elm, ico);
  inst(scene, kit.mat(0x7a5a3c, { unique: true }), trk, unitBox());
  inst(scene, kit.mat(0x2f5a34, { unique: true }), cyp, coneGeo);

  // cars on the riverside road
  const cars = [];
  for (let n = 0; n < 14; n++) {
    const c = kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7]); cars.push({ c, v: (n % 2 ? 1 : -1) * (9 + (n % 4) * 2), x0: n * 55, z: 147 + (n % 2 ? 1.5 : -1.5) });
  }
  on(t => cars.forEach(o => { const x = -300 + (((o.x0 + o.v * t) % 700) + 700) % 700; const y = H(x, o.z) + 0.1; o.c.position.set(x, y, o.z); o.c.rotation.set(0, o.v > 0 ? 0 : Math.PI, (o.v > 0 ? 1 : -1) * Math.atan(0.12)); }));
  const walkers = [];
  for (let n = 0; n < 40; n++) walkers.push({ p: kit.person(scene, [0, 0, 0], 1.1), x0: n * 23, v: (n % 2 ? 1 : -1) * (1.2 + (n % 5) * 0.2), z: 151 + (n % 3) });
  on(t => walkers.forEach(w => { const x = -260 + (((w.x0 + w.v * t) % 600) + 600) % 600; w.p.position.set(x, H(x, w.z), w.z); }));

  // ---------------- the palace city (group at y = Y) ----------------
  const pal = new THREE.Group(); pal.position.y = Y; scene.add(pal);
  const M = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const mRed = M(0xb9613f), mTower = M(0xa9573a), mCream = M(0xf0e4c8), mMarble = M(0xf3eee4), mRoof = M(0xb5603c), mDark = M(0x3c2f28), mWin = M(0x2c2420);
  const laceTex = [0, 1, 2].map(k => laceTexture(k));
  const laceMat = laceTex.map(t => new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
  const laceRep = (rx, ry, k = 0) => { const t = laceTexture(k); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }); };
  const tileT = tileTexture();
  const tileRep = (rx, ry) => { const t = tileT.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }); };
  const box = (p, [w, h, d], mat, [x, y, z]) => kit.box(p, [w, h, d], 0, [x, y, z], { material: mat });
  const planeAt = (p, w, h, mat, [x, y, z], ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; p.add(m); return m; };

  // perimeter walls + 30 towers
  const PW = [[-238, -30], [-218, -58], [145, -58], [158, -25], [158, 22], [140, 38], [-218, 38], [-238, 18]];
  const wallSegs = [], towers = [];
  let perim = 0; const edges = PW.map((a, i) => { const b = PW[(i + 1) % PW.length]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); const e = { a, b, l, s0: perim }; perim += l; return e; });
  const ptAt = s => { s = ((s % perim) + perim) % perim; for (const e of edges) if (s <= e.s0 + e.l) { const k = (s - e.s0) / e.l; return [lerp(e.a[0], e.b[0], k), lerp(e.a[1], e.b[1], k), Math.atan2(e.b[1] - e.a[1], e.b[0] - e.a[0])]; } return [PW[0][0], PW[0][1], 0]; };
  for (let s = 0; s < perim; s += 10) {
    const [x0, z0, ang] = ptAt(s), [x1, z1] = ptAt(Math.min(perim, s + 10)), l = Math.hypot(x1 - x0, z1 - z0);
    const g = new THREE.Group(); g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); g.rotation.y = -ang; pal.add(g);
    box(g, [l + 0.2, 18, 3], mRed, [0, -9, 0]);
    for (let k = -l / 2 + 0.8; k < l / 2; k += 2.2) box(g, [1.1, 1.3, 3], mRed, [k, 9, 0]);
    g.userData.s = s; wallSegs.push(g);
  }
  for (let k = 0; k < 30; k++) {
    let s = (k + 0.5) * perim / 30; let [x, z, ang] = ptAt(s);
    if (Math.hypot(x + 20, z - 38) < 16) { s += 14; [x, z, ang] = ptAt(s); }
    const h = 15 + (k * 7 % 5) * 1.3, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -ang; pal.add(g);
    box(g, [9, h + 9, 9], mTower, [0, -9, 0]);
    for (const [mx, mz] of [[-3.6, -4], [0, -4], [3.6, -4], [-3.6, 4], [0, 4], [3.6, 4], [-4, 0], [4, 0]]) box(g, [1.3, 1.4, 1.1], mTower, [mx, h, mz]);
    box(g, [1.2, 1.8, 9.1], mWin, [0, h - 5, 0]);
    g.userData.s = s; towers.push(g);
  }

  // medina houses, gardens and cypresses on the plateau (skip the palace core, alcazaba and the channel)
  const rP = rng(33), mh = [], mr = [], mc = [];
  for (let x = -205; x < 140; x += 12) for (let z = -50; z < 32; z += 12) {
    if (x > -50 && x < 58 && z > -36) continue;
    if (x > 40 && z > 2 && z < 18) continue;
    if (x > -88 && x < -52 && z > 10) continue;          // gate street (carriers)
    if (rP() < 0.18) { mc.push({ p: [x, 0, z], s: [1.4, 8, 1.4] }); continue; }
    const w = 7 + rP() * 3, d = 7 + rP() * 3, h = 4 + rP() * 4;
    mh.push({ p: [x, 0, z], s: [w, h, d] }); mr.push({ p: [x, h, z], s: [w * 1.4, 2, d * 1.4] });
  }
  const medina = new THREE.Group(); pal.add(medina);
  inst(medina, M(0xe9dcc2), mh, unitBox()); inst(medina, mRoof, mr, pyrGeo()); inst(medina, M(0x2f5a34), mc, coneGeo);
  // alcazaba keep
  const alc = new THREE.Group(); pal.add(alc);
  box(alc, [12, 27, 12], mTower, [-226, 0, 0]); box(alc, [3, 9, 60], mRed, [-206, 0, -10]);

  // ---------- Court of the Myrtles (pool 34 x 7.1 m) + Comares tower (45 m) ----------
  const MX = -20, PX0 = -23.55, PX1 = -16.45, PZ0 = -16, PZ1 = 18;
  const myr = new THREE.Group(); pal.add(myr);
  box(myr, [PX0 + 31.5, 1, 37], mMarble, [(-31.5 + PX0) / 2, 0, 1.5]);
  box(myr, [-8.5 - PX1, 1, 37], mMarble, [(PX1 - 8.5) / 2, 0, 1.5]);
  box(myr, [PX1 - PX0, 1, 1], mMarble, [MX, 0, PZ0 - 0.5]);
  box(myr, [PX1 - PX0, 1, 2], mMarble, [MX, 0, PZ1 + 1]);
  const poolBed = box(myr, [PX1 - PX0, 0.2, PZ1 - PZ0], M(0xc8b28c), [MX, 0, (PZ0 + PZ1) / 2]);
  const poolWaterMat = M(0x4f9fc4, { roughness: 0.15, metalness: 0.2 });
  const poolWater = box(myr, [PX1 - PX0, 1, PZ1 - PZ0], poolWaterMat, [MX, 0.2, (PZ0 + PZ1) / 2]); poolWater.visible = false; poolWater.castShadow = false;
  const mirror = new Reflector(new THREE.PlaneGeometry(PX1 - PX0, PZ1 - PZ0), { textureWidth: 640, textureHeight: 640, color: 0x9ab8c4, clipBias: 0.003 });
  { const ob = mirror.onBeforeRender; const hid = []; mirror.onBeforeRender = function (...a) { scene.traverseVisible(o => { if (o.isSprite) { hid.push(o); o.visible = false; } }); ob.apply(this, a); hid.forEach(o => (o.visible = true)); hid.length = 0; }; }
  mirror.rotation.x = -Math.PI / 2; mirror.position.set(MX, 0.87, (PZ0 + PZ1) / 2); myr.add(mirror); mirror.visible = false;
  const hedges = [-24.45, -15.55].map(x => box(myr, [1.1, 1.2, 31], M(0x3f7236), [x, 1, 1]));
  const arcN = new THREE.Mesh(arcadeGeo(23, 7, 7, 2.5, 5.2, 1.2), mCream); arcN.position.set(MX, 1, 20.6); arcN.castShadow = true; myr.add(arcN);
  const arcS = new THREE.Mesh(arcadeGeo(23, 12, 7, 2.5, 6, 1.2), mCream); arcS.position.set(MX, 1, -17.6); arcS.castShadow = true; myr.add(arcS);
  box(myr, [23, 0.6, 1.4], laceMat[0], [MX, 6.0, 20.6]); box(myr, [23, 0.6, 1.4], laceMat[0], [MX, 7.3, -17.6]);
  for (const x of [-32.1, -7.9]) {
    box(myr, [1.2, 11, 38], mCream, [x, 0, 1.5]);
    for (let z = -12; z <= 16; z += 7) { box(myr, [1.3, 3.6, 1.8], mWin, [x, 1, z]); box(myr, [1.3, 1.2, 1.2], mWin, [x, 6.5, z]); }
    box(myr, [1.3, 1.2, 38], tileRep(19, 1), [x, 1, 1.5]);
  }
  box(myr, [10, 10, 44], mCream, [-37.5, 0, 1]); box(myr, [10.6, 3, 44.6], mRoof, [-37.5, 10, 1]);
  box(myr, [9.5, 10, 44], mCream, [-2.75, 0, 1]); box(myr, [10, 3, 44.6], mRoof, [-2.75, 10, 1]);
  box(myr, [30, 12, 12], mCream, [MX, 0, -25]); box(myr, [30.6, 3, 12.6], mRoof, [MX, 12, -25]);
  const comares = new THREE.Group(); comares.position.set(MX, -18, 30); myr.add(comares);   // 45 m from its outer base, ~27 m above the court
  box(comares, [16, 45, 16], M(0xc47a50), [0, 0, 0]);
  for (let k = -7; k <= 7; k += 2) for (const s of [-1, 1]) { box(comares, [1.2, 1.5, 1], M(0xc47a50), [k, 45, s * 7.6]); box(comares, [1, 1.5, 1.2], M(0xc47a50), [s * 7.6, 45, k]); }
  for (const x of [-4, 0, 4]) for (const y of [30, 37]) box(comares, [1.6, 3.2, 16.2], mWin, [x, y, 0]);
  for (const z of [-4, 0, 4]) for (const y of [30, 37]) box(comares, [16.2, 3.2, 1.6], mWin, [0, y, z]);
  box(myr, [23, 7, 1.6], mCream, [MX, 1, 22]);

  // ---------- Court of the Lions ----------
  const LC = V(25, 0, -5);                 // local (pal) coords
  const lio = new THREE.Group(); pal.add(lio);
  box(lio, [34, 0.3, 21], M(0xe7dcc2), [25, 0, -5]);
  // outer walls
  for (const [w, d, x, z] of [[34.8, 0.8, 25, 5.9], [34.8, 0.8, 25, -15.9], [0.8, 21, 8, -5], [0.8, 21, 42, -5]]) box(lio, [w, 9, d], mCream, [x, 0, z]);
  for (const [w, d, x, z] of [[34.8, 0.9, 25, 5.85], [34.8, 0.9, 25, -15.85], [0.9, 21, 8.05, -5], [0.9, 21, 41.95, -5]]) box(lio, [w, 1.1, d], tileRep(Math.max(w, d) / 2, 0.6), [x, 0.3, z]);
  for (const [x, z, w, d] of [[25, 5.9, 4, 1], [25, -15.9, 4, 1], [8, -5, 1, 4], [42, -5, 1, 4]]) box(lio, [w, 5.5, d], M(0x7a5a3e), [x, 0.3, z]);
  // halls (four walls each) + roofs; Two Sisters is tall to hold the dome
  const halls = [
    { x0: 19, x1: 31, z0: 5.9, z1: 17.9, h: 19, name: 'sis' },
    { x0: 19, x1: 31, z0: -27.9, z1: -15.9, h: 15, name: 'abe' },
    { x0: 42, x1: 50, z0: -15.9, z1: 5.9, h: 11, name: 'east' },
    { x0: 0, x1: 8, z0: -15.9, z1: 5.9, h: 11, name: 'west' },
  ];
  const hallRoofs = [], hallFountains = [];
  for (const h of halls) {
    const cx = (h.x0 + h.x1) / 2, cz = (h.z0 + h.z1) / 2, w = h.x1 - h.x0, d = h.z1 - h.z0;
    box(lio, [w, h.h, 0.8], mCream, [cx, 0, h.z0]); box(lio, [w, h.h, 0.8], mCream, [cx, 0, h.z1]);
    box(lio, [0.8, h.h, d], mCream, [h.x0, 0, cz]); box(lio, [0.8, h.h, d], mCream, [h.x1, 0, cz]);
    box(lio, [w, 0.3, d], mMarble, [cx, 0, cz]);
    const roof = new THREE.Group(); roof.position.set(cx, h.h, cz); lio.add(roof);
    box(roof, [w + 0.8, 0.6, d + 0.8], mRoof, [0, 0, 0]);
    const pr = new THREE.Mesh(pyrGeo(), mRoof); pr.scale.set(w * 1.1, 4, d * 1.1); pr.position.y = 0.6; pr.castShadow = true; roof.add(pr);
    hallRoofs.push(roof);
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.5, 12), mMarble); f.position.set(cx, 0.3, cz); f.castShadow = true; lio.add(f);
    hallFountains.push(V(cx, 0, cz));
    h.cx = cx; h.cz = cz;
  }
  // Two Sisters interior: lace walls, squinches, muqarnas dome
  const SIS = halls[0];
  planeAt(lio, 11.2, 10, laceRep(5, 4, 1), [SIS.cx, 6.4, SIS.z0 + 0.42], 0);
  planeAt(lio, 11.2, 10, laceRep(5, 4, 1), [SIS.cx, 6.4, SIS.z1 - 0.42], Math.PI);
  planeAt(lio, 11.2, 10, laceRep(5, 4, 2), [SIS.x0 + 0.42, 6.4, SIS.cz], Math.PI / 2);
  planeAt(lio, 11.2, 10, laceRep(5, 4, 2), [SIS.x1 - 0.42, 6.4, SIS.cz], -Math.PI / 2);
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const b = box(lio, [4, 1.2, 1.2], mCream, [SIS.cx + sx * 4.3, 11.4, SIS.cz + sz * 4.3]); b.rotation.y = sx * sz > 0 ? -Math.PI / 4 : Math.PI / 4; }
  box(lio, [11.2, 0.6, 11.2], mCream, [SIS.cx, 18.4, SIS.cz]);
  const domeG = new THREE.Group(); domeG.position.set(SIS.cx, 0, SIS.cz); lio.add(domeG);
  const dome = muqarnas(kit, domeG, { rim: 5.5, tiers: 11, rise: 6.4, y0: 11.6 });
  const domeLight = new THREE.PointLight(0xffe2b0, 0, 30, 1.2); domeLight.position.set(SIS.cx, 5, SIS.cz); lio.add(domeLight);
  // central fountain: ring basin, 12 lions, upper basin
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.6, 12, 1, true), mMarble); ring.position.set(LC.x, 0.6, LC.z); lio.add(ring);
  const ringFloor = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.15, 0.1, 12), M(0xc8b28c)); ringFloor.position.set(LC.x, 0.35, LC.z); lio.add(ringFloor);
  const ringWater = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, 0.1, 12), poolWaterMat); ringWater.position.set(LC.x, 0.55, LC.z); ringWater.visible = false; lio.add(ringWater);
  const lions = [];
  for (let k = 0; k < 12; k++) {
    const a = k / 12 * Math.PI * 2 + Math.PI / 12, L = lion(kit, lio);
    L.position.set(LC.x + Math.cos(a) * 1.55, 0.4, LC.z + Math.sin(a) * 1.55); L.rotation.y = -a; L.userData.a = a; lions.push(L);
  }
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.2, 0.55, 12), mMarble); bowl.position.set(LC.x, 1.75, LC.z); bowl.castShadow = true; lio.add(bowl);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 1.1, 8), mMarble); stem.position.set(LC.x, 2.4, LC.z); lio.add(stem);
  const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.3, 0.25, 10), mMarble); topBowl.position.set(LC.x, 3.0, LC.z); lio.add(topBowl);
  const bowlWater = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.08, 12), poolWaterMat); bowlWater.position.set(LC.x, 1.98, LC.z); bowlWater.visible = false; lio.add(bowlWater);
  // water channels in a cross, from each hall fountain to the ring basin
  const chMat = M(0x4fb3e0, { emissive: 0x1a78b0, emissiveIntensity: 0.5, roughness: 0.2 });
  const channels = hallFountains.map(f => {
    const dir = V(LC.x - f.x, 0, LC.z - f.z), len = dir.length() - 3.2; dir.normalize();
    const trough = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 1), mDark); trough.position.set(f.x + dir.x * len / 2, 0.3, f.z + dir.z * len / 2); trough.scale.z = len; trough.rotation.y = Math.atan2(dir.x, dir.z); lio.add(trough);
    const g = new THREE.BoxGeometry(0.45, 0.1, 1); g.translate(0, 0, 0.5);
    const w = new THREE.Mesh(g, chMat); w.position.set(f.x, 0.34, f.z); w.rotation.y = Math.atan2(dir.x, dir.z); w.scale.z = 0.001; w.visible = false; lio.add(w);
    return { w, len };
  });
  // 124 columns (pairs and singles) on the ring x 11..39, z -12.5..2.5 + lace arch band + gallery roof
  const colPos = [], rx0 = 11, rx1 = 39, rz0 = -12.5, rz1 = 2.5, per = 2 * (rx1 - rx0 + rz1 - rz0);
  const ringPt = s => { s = ((s % per) + per) % per; const a = rx1 - rx0, b = rz1 - rz0;
    if (s < a) return [rx0 + s, rz0]; s -= a; if (s < b) return [rx1, rz0 + s]; s -= b; if (s < a) return [rx1 - s, rz1]; s -= a; return [rx0, rz1 - s]; };
  for (let k = 0; k < 124; k++) { const s = Math.floor(k / 2) * per / 62 + (k % 2) * 0.42 + 0.3; colPos.push(ringPt(s)); }
  colPos.sort((p, q) => Math.atan2(p[1] - LC.z, p[0] - LC.x) - Math.atan2(q[1] - LC.z, q[0] - LC.x));
  const colGeo = new THREE.CylinderGeometry(0.13, 0.15, 3.9, 8); colGeo.translate(0, 1.95 + 0.3, 0);
  const capGeo = new THREE.BoxGeometry(0.42, 0.35, 0.42); capGeo.translate(0, 4.35, 0);
  const columns = colPos.map(([x, z]) => { const g = new THREE.Group(); g.position.set(x, 0, z); lio.add(g); const c = new THREE.Mesh(colGeo, mMarble); c.castShadow = true; const cp = new THREE.Mesh(capGeo, mMarble); g.add(c, cp); g.visible = false; return g; });
  const band = new THREE.Group(); lio.add(band);
  for (const [w, d, x, z] of [[28.6, 0.5, 25, rz0], [28.6, 0.5, 25, rz1], [0.5, 15.5, rx0, -5], [0.5, 15.5, rx1, -5]]) box(band, [w, 1.6, d], laceMat[2], [x, 4.5, z]);
  const gRoof = new THREE.Group(); lio.add(gRoof);
  for (const [w, d, x, z] of [[34, 3.6, 25, -14.2], [34, 3.6, 25, 4.2], [3.4, 15, 9.6, -5], [3.4, 15, 40.4, -5]]) box(gRoof, [w, 0.6, d], mRoof, [x, 6.1, z]);
  band.visible = false; gRoof.visible = false;
  // plaster lace panels on the north gallery wall (court face z = 5.5)
  const panels = [];
  for (let row = 0; row < 2; row++) for (let x = 9.3; x < 41; x += 2.15) {
    if (Math.abs(x - 25) < 2.6) continue;
    const m = planeAt(lio, 2.0, 1.9, laceMat[(panels.length + row) % 3], [x, 2.6 + row * 2.0, 5.47], Math.PI); m.visible = false; panels.push(m);
  }
  panels.sort((a, b) => a.position.x - b.position.x || a.position.y - b.position.y);
  // mould: a wooden tray with a raised star pattern on its face (+z faces the wall)
  const mould = new THREE.Group(); lio.add(mould); mould.visible = false;
  { const wood = M(0x8a5e3a), dk = M(0x5e3e22);
    kit.box(mould, [2.1, 2.0, 0.12], 0, [0, -1.0, 0], { material: wood });
    for (const [w, h, x, y] of [[2.1, 0.14, 0, 0.93], [2.1, 0.14, 0, -1.07], [0.14, 2.0, 1.0, -1.0], [0.14, 2.0, -1.0, -1.0]]) kit.box(mould, [w, h, 0.32], 0, [x, y, 0.1], { material: dk });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.75), new THREE.MeshStandardMaterial({ map: laceTexture(0, '#a87a4c', '#4e3018'), roughness: 0.9 }));
    face.position.z = 0.065; mould.add(face);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const b = kit.box(mould, [0.22, 0.22, 0.14], 0, [i * 0.55, j * 0.55 - 0.11, 0.12], { material: dk }); b.rotation.z = Math.PI / 4; }
    const handle = kit.box(mould, [0.9, 0.18, 0.3], 0, [0, -0.09, -0.25], { material: dk }); }
  // filler between the courts
  box(lio, [6, 9, 12], mCream, [5, 0, 12]); box(lio, [6.6, 2, 12.6], mRoof, [5, 9, 12]);
  box(lio, [12, 9, 12], mCream, [44, 0, 12]); box(lio, [12.6, 2, 12.6], mRoof, [44, 9, 12]);

  // ---------- Acequia Real: channel from the dam along the hillside into the hill ----------
  const path = channelPath(), PL = pathLen(path);
  const qInst = (mat, list, cast = true) => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, list.length); const d = new THREE.Object3D();
    list.forEach((o, i) => { d.position.copy(o.p); d.quaternion.copy(o.q); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
    m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m;
  };
  const segs = [], trough = [], bench = [];
  let acc = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const A = path[i], B = path[i + 1], len = A.distanceTo(B), dir = B.clone().sub(A).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir), side = V(dir.z, 0, -dir.x).normalize(), mid = A.clone().add(B).multiplyScalar(0.5);
    trough.push({ p: mid.clone().add(V(0, -0.35, 0)), q, s: [2.2, 0.3, len + 0.3] });
    for (const sgn of [-1, 1]) trough.push({ p: mid.clone().addScaledVector(side, sgn * 1.0).add(V(0, 0.1, 0)), q, s: [0.35, 0.9, len + 0.3] });
    bench.push({ p: mid.clone().add(V(0, -2.2, 0)), q, s: [4.2, 3.6, len + 0.4] });
    const g = new THREE.BoxGeometry(1.6, 0.3, 1); g.translate(0, 0, 0.5);
    const w = new THREE.Mesh(g, chMat); w.position.copy(A).add(V(0, -0.05, 0)); w.quaternion.copy(q); w.visible = false; scene.add(w);
    segs.push({ w, s0: acc, len }); acc += len;
  }
  qInst(M(0xb7a07a), trough); qInst(M(0xa89170), bench);
  const front = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), M(0xbfe8ff, { emissive: 0x5fbfff, emissiveIntensity: 0.8, transparent: true, opacity: 0.85 })); front.visible = false; scene.add(front);
  // aqueduct where the channel crosses into the walls (x 140..160)
  for (let k = 0; k < 4; k++) { const p = alongPath(path, PL - 130 + k * 9); if (p.x > 120 && p.x < 162) box(scene, [3, p.y - Y + 6, 3], mRed, [p.x, Y - 6, p.z]); }
  // dam (Presa Real) + reservoir
  const dam = new THREE.Group(); dam.position.set(DAM_X, R(DAM_X), (RZ0 + RZ1) / 2); scene.add(dam);
  box(dam, [4, 6.5, RZ1 - RZ0 + 6], M(0xa99577), [0, -3.5, 0]);
  for (let z = -8; z <= 8; z += 2.2) box(dam, [1, 0.8, 1.2], M(0x8c7a5e), [-2.4, 2.6, z]);
  const reservoir = box(dam, [26, 0.4, RZ1 - RZ0 - 1], M(0x5fa6c4, { roughness: 0.25 }), [14, 0, 0]);
  const spill = []; for (let n = 0; n < 24; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.4, 6, 5), M(0xe8f6ff, { emissive: 0x6fbfef, emissiveIntensity: 0.4 })); dam.add(m); spill.push(m); }
  dam.visible = false;
  // noria + albercón basin at the Generalife hill
  const NX = 240, NZ = zc(NX), NY = yc(NX);
  const nor = noria(kit, scene, 4.6); nor.group.position.set(NX, NY - 0.4, NZ); nor.group.rotation.y = -Math.PI / 2;
  box(scene, [9, 6, 9], M(0xa89170), [NX, NY - 1.4, NZ - 4.2]);
  const alb = new THREE.Group(); alb.position.set(NX - 1, NY, NZ - 11); scene.add(alb);
  box(alb, [14, 9.6, 6], M(0xb7a07a), [0, -4, 0]);
  const albWater = box(alb, [13, 0.3, 5], poolWaterMat, [0, 5.3, 0]); albWater.castShadow = false;
  const trough2 = box(scene, [1, 0.3, 6], M(0x8a5e3a), [NX + 0.6, NY + 9.7, NZ - 4]); trough2.rotation.x = -0.1;
  const drops = []; for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), M(0xcdeeff, { emissive: 0x6fbfef, emissiveIntensity: 0.6 })); scene.add(m); drops.push(m); }
  const gardens = []; for (let n = 0; n < 16; n++) { const x = NX - 30 + (n % 8) * 7, z = NZ - 24 - Math.floor(n / 8) * 8; const m = kit.tree(scene, [x, H(x, z), z], 0.9); m.scale.setScalar(0.001); gardens.push(m); }

  // ---------- people and props ----------
  // water carriers on the steep path from the river to the gate (x ~ -70)
  const CXp = -70, carriers = [];
  for (let n = 0; n < 9; n++) carriers.push({ p: jugCarrier(kit, scene, 1.3), ph: n / 9, up: n % 3 !== 2 });
  const donk = donkeyCart(kit, scene); donk.scale.setScalar(1.3);
  const spillDrops = []; for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 5), M(0xcdeeff, { emissive: 0x6fbfef, emissiveIntensity: 0.6 })); scene.add(m); spillDrops.push(m); }
  const carrierPos = u => { const z = lerp(RZ0 - 2, 42, u), x = CXp + Math.sin(u * 18) * 2.5; return V(x, H(x, z), z); };
  // Myrtles court people
  const myrPeople = []; for (let n = 0; n < 10; n++) myrPeople.push({ p: kit.person(pal, [0, 1, 0], 1.0), x: n % 2 ? -28 : -12, z0: -14 + n * 3, v: 0.7 + (n % 3) * 0.2 });
  const thirsty = kit.person(pal, [MX - 1.5, 0.2, -6], 1.0);
  const dust = []; for (let n = 0; n < 12; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), M(0xd9c49a, { transparent: true, opacity: 0.6 })); m.castShadow = false; pal.add(m); dust.push({ m, x: MX + (n % 4 - 1.5) * 5, z: -12 + Math.floor(n / 4) * 10, ph: n * 0.37 }); }
  const weed = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 1), M(0x9a7a4a, { wireframe: true })); pal.add(weed);
  const mist = []; for (let n = 0; n < 26; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), M(0xffffff, { transparent: true, opacity: 0.3 })); m.castShadow = false; pal.add(m); mist.push({ m, x: lerp(PX0 + 0.8, PX1 - 0.8, (n * 0.618) % 1), z: PZ0 + 1 + (n / 26) * (PZ1 - PZ0 - 2), ph: (n * 0.37) % 1 }); }
  // hot people in the Lions halls
  const hot = []; halls.forEach((h, hi) => { for (let n = 0; n < 4; n++) hot.push({ p: kit.person(lio, [h.cx + (n % 2 ? 2 : -2), 0.3, h.cz + (n < 2 ? 2 : -2)], 1.0), n: n + hi * 4 }); });
  const lionsPeople = []; for (let n = 0; n < 10; n++) lionsPeople.push({ p: kit.person(lio, [0, 0.3, 0], 1.0), s0: n * 8.6, v: 0.8 + (n % 3) * 0.25 });
  // fountain jets (droplets from each lion mouth into the ring basin) + top jet
  const jetGeo = new THREE.SphereGeometry(0.07, 6, 4), jetMat = M(0xdff4ff, { emissive: 0x7fcfff, emissiveIntensity: 0.6 });
  const jets = []; lions.forEach((L, k) => { for (let n = 0; n < 5; n++) { const m = new THREE.Mesh(jetGeo, jetMat); m.visible = false; lio.add(m); jets.push({ m, L, n }); } });
  const topJet = []; for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(jetGeo, jetMat); m.visible = false; lio.add(m); topJet.push({ m, n }); }

  // Gus
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const gusLion = lions[3];

  // ---------------- labels ----------------
  scene.updateMatrixWorld(true);
  const W = (lx, ly, lz) => [lx, ly + Y, lz];
  const lbl6 = kit.label(scene, '6 km', [DAM_X - 6, R(DAM_X) + 14, 128], 7);
  const lblAce = kit.label(scene, 'ACEQUIA REAL', [0, 0, 0], 4.2);
  const lbl34 = kit.label(scene, '34 m', W(MX, 6, 1), 3.2);
  const lbl45 = kit.label(scene, '45 m', W(MX + 9.5, 17, 24), 3.2);
  const lbl12 = kit.label(scene, '12 LIONS', W(LC.x, 6.2, LC.z), 1.5);
  const lbl124 = liveLabel(scene, W(LC.x, 4.4, LC.z), 1.5, { maxChars: 11 });
  const lbl5k = kit.label(scene, '5,000+ CELLS', W(SIS.cx, 9.2, SIS.cz), 1.3);
  const title = kit.label(scene, 'ALHAMBRA', W(MX + 10, 92, 10), 40);
  const sub = kit.label(scene, 'Granada · Spain', W(MX + 10, 64, 10), 15);
  const bThirst = kit.bubble(scene, 'Water?', W(MX - 1.5, 3.2, -6), 1.6);
  const bAgain = kit.bubble(scene, 'Uphill again?!', [0, 0, 0], 1.5);
  const bHot = kit.bubble(scene, 'So hot!', W(halls[1].cx - 2, 3.2, halls[1].cz + 2), 4.0);
  const bPfft = kit.bubble(scene, 'Pfft!', [0, 0, 0], 0.9);
  const bNext = kit.bubble(scene, 'Next?', W(MX + 1, 31.5, 30), 4);
  const allLabels = [lbl6, lblAce, lbl34, lbl45, lbl12, lbl124, lbl5k, title, sub, bThirst, bAgain, bHot, bPfft, bNext];
  allLabels.forEach(l => (l.visible = false));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b, dur) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a, dur); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const WW = words || [];
  const at = (re, t0 = 0) => (WW.find(w => w.s >= t0 - 0.05 && re.test(w.w)) || {}).s;
  const tSix = at(/^six/i, T0(6)) ?? T0(6) + 1, t34 = at(/^thirty/i, T0(10)) ?? T0(10) + 2.5, t45 = at(/^forty/i, T0(11)) ?? T0(11) + 1.5;
  const t12 = at(/^twelve/i, T0(15)) ?? T0(15) + 0.6, t124 = at(/^hundred/i, T0(15)) ?? T0(15) + 2, t5k = at(/^five/i, T0(18)) ?? T0(18) + 3;
  const wallStart = T0(1) + 0.1, fillT0 = T0(10) + 0.6, fillT1 = t34 + 1.2;
  const front0 = T0(7) + 0.15, front1 = T1(7) - 0.2;
  const gusT = T0(16), lionWorld = () => gusLion.getWorldPosition(new THREE.Vector3());

  // ---------------- timeline ----------------
  on(t => {
    const gk = prog(t, T0(19) - 0.3, 1.6);
    setGolden(gk);
    if (gk === 0) sun.color.setHex(t >= T0(12) && t < T0(13) ? 0xffb070 : 0xfff6e8);
    sun.intensity = t >= T0(12) && t < T0(13) ? 3.4 : 2.6;
    const shotFocus = t < T0(3) ? [-60, 20] : t < T0(5) ? [-70, 80] : t < T0(7) ? [470, 110] : t < T0(8) ? [lerp(470, 60, prog(t, front0, front1 - front0, ease.linear)), 60] : t < T0(9) ? [NX, NZ] : t < T0(19) ? [10, 0] : [-20, 40];
    focusSun(shotFocus[0], shotFocus[1]);

    // S1 walls rise in sequence round the perimeter, towers pop, city appears
    const built = t >= wallStart;
    wallSegs.forEach(g => { const k = prog(t, wallStart + g.userData.s / perim * 2.0, 0.5, ease.out); g.visible = k > 0.001; g.scale.y = Math.max(0.001, k); });
    towers.forEach(g => { const k = prog(t, wallStart + 0.3 + g.userData.s / perim * 2.0, 0.5, ease.back); g.visible = k > 0.001; g.scale.set(1, Math.max(0.001, k), 1); });
    const inner = prog(t, wallStart + 0.6, 1.6, ease.out);
    [medina, myr, lio, alc].forEach(g => { g.visible = built; g.scale.y = Math.max(0.001, inner); });

    // S2 dry court: dust puffs, tumbleweed, thirsty person
    const dry = t < fillT0;
    dust.forEach(d => { const u = ((t * 0.7 + d.ph) % 1); d.m.visible = t >= T0(2) - 0.2 && t < T0(3); d.m.position.set(d.x + u * 3, 1 + u * 1.5, d.z); d.m.scale.setScalar(0.3 + u * 1.6); d.m.material.opacity = 0.6 * (1 - u); });
    weed.visible = t >= T0(2) - 0.2 && t < T0(3); weed.position.set(MX - 8 + (t - T0(2)) * 7, 1.6, -4); weed.rotation.z = -(t - T0(2)) * 8;
    thirsty.visible = t < T0(9); thirsty.position.y = 0.2 + Math.abs(Math.sin(t * 6)) * 0.05;
    show(bThirst, t, T0(2) + 0.15, T0(3), 0.35);

    // S3-S4 water carriers trudge up; one spills
    carriers.forEach((c, n) => {
      const u = ((c.ph + (t - T0(3)) * 0.02 * (c.up ? 1 : -1)) % 1 + 1) % 1, p = carrierPos(c.up ? u : 1 - u);
      c.p.position.copy(p); c.p.position.y += Math.abs(Math.sin(t * 5 + n)) * 0.12; c.p.rotation.y = c.up ? Math.PI / 2 : -Math.PI / 2;
      c.p.userData.jug.rotation.z = Math.sin(t * 4 + n) * 0.15;
    });
    const hero = carriers[0], heroP = carrierPos(0.55 + (t - T0(3)) * 0.008);
    hero.p.position.copy(heroP); hero.p.position.y += Math.abs(Math.sin(t * 5)) * 0.12;
    const spillK = prog(t, T0(4) + 0.4, 0.5);
    hero.p.userData.jug.rotation.z = t >= T0(4) ? 0.15 + 1.2 * spillK : 0.1;
    spillDrops.forEach((d, n) => { const u = ((t - T0(4) - 0.6) * 0.8 + n / 16) % 1.5; d.visible = t >= T0(4) + 0.6 && t < T0(5) && u >= 0 && u < 1.2; const z = heroP.z + 0.6 + u * 9, x = heroP.x + Math.sin(n) * 0.6; d.position.set(x, H(x, z) + 0.25 + Math.max(0, 2 - u * 6), z); });
    const dk = (t * 0.015) % 1, dp = carrierPos(dk); donk.position.copy(dp); donk.rotation.y = Math.PI / 2;
    show(bAgain, t, T0(4) + 0.5, T0(5), 0.35); bAgain.position.set(heroP.x - 0.2, heroP.y + 3.0, heroP.z);

    // S6 dam + 6 km
    dam.visible = t >= T0(6) + 0.6;
    if (dam.visible) { const k = prog(t, T0(6) + 0.6, 0.5, ease.back); dam.scale.set(1, Math.max(0.01, k), 1); }
    reservoir.scale.y = 1 + 6 * prog(t, T0(6) + 1.2, 1.5); reservoir.position.y = 0.2 * reservoir.scale.y;
    spill.forEach((m, n) => { const u = ((t * 0.9 + n / 24) % 1); m.position.set(-2.6 - u * 6, 2.8 - u * u * 6, -8 + (n % 8) * 2.2); m.visible = t >= T0(6) + 1.4; });
    show(lbl6, t, tSix, T0(7), 0.45);

    // S7 water front races along the Acequia Real
    const fd = t < front0 ? -1 : PL * prog(t, front0, front1 - front0, ease.linear);
    segs.forEach(sg => { const k = clamp((fd - sg.s0) / sg.len); sg.w.visible = k > 0.001; sg.w.scale.z = Math.max(0.001, k * sg.len); });
    const fp = alongPath(path, fd); front.visible = t >= front0 && t < T1(7); front.position.copy(fp).add(V(0, 0.3, 0)); front.scale.set(1 + 0.25 * Math.sin(t * 20), 0.7, 1);
    lblAce.visible = t >= T0(7) + 0.4 && t < T0(8); if (lblAce.visible) pop(lblAce, t, T0(7) + 0.4);

    // S8 noria: wheel turns, donkey circles, pots pour into the albercón, gardens grow
    nor.wheel.rotation.x = -t * 0.7; nor.gear.rotation.y = t * 0.45;
    nor.donkey.position.y = Math.abs(Math.sin(t * 6)) * 0.08;
    drops.forEach((d, n) => { const u = ((t * 1.3 + n / 14) % 1); d.visible = t >= T0(8) - 0.2 && t < T0(10); d.position.set(NX + 0.6 + (Math.sin(n * 3) * 0.2), NY + 9.9 - u * 2.5, NZ - 1 - u * 6); });
    albWater.scale.y = 1 + 4 * prog(t, T0(8) + 0.5, 3); albWater.position.y = 5.0 + 0.15 * albWater.scale.y;
    gardens.forEach((m, n) => kit.popScale(m, prog(t, T0(8) + 1.8 + n * 0.12, 0.5, ease.back)));

    // S10 pool fills, myrtles grow; S11 mist
    const fill = prog(t, fillT0, fillT1 - fillT0, ease.inOut);
    poolWater.visible = fill > 0.001 && fill < 0.999;
    poolWater.scale.y = Math.max(0.01, fill * 0.66); poolWater.position.y = 0.2;
    poolBed.material.color.setHex(fill > 0.05 ? 0x5b8a8f : 0xc8b28c);
    mirror.visible = fill >= 0.999 && t >= T0(9) && t < T0(12);
    const mirrorSub = fill >= 0.999 && !mirror.visible; if (mirrorSub) { poolWater.visible = true; poolWater.scale.y = 0.66; }
    hedges.forEach((h, n) => { const k = prog(t, fillT0 + 0.8 + n * 0.3, 1.2, ease.out); h.visible = k > 0.001; h.scale.y = Math.max(0.001, k); });
    show(lbl34, t, t34, T0(11), 0.45);
    show(lbl45, t, t45, T0(12), 0.45);
    mist.forEach(o => { const u = (t * 0.35 + o.ph) % 1; o.m.visible = t >= T0(11) && t < T0(12); o.m.position.set(o.x + Math.sin(t + o.ph * 9) * 0.4, 1.0 + u * 4, o.z); o.m.scale.setScalar(0.4 + u * 1.4); o.m.material.opacity = 0.35 * Math.sin(u * Math.PI); });
    myrPeople.forEach(o => { o.p.visible = t >= T0(10); const z = -15 + (((o.z0 + 15) + t * o.v) % 32); o.p.position.set(o.x, 1, z); });

    // S12 heat (roofs off), S13-14 channels fill from the halls into the fountain
    const cut = t >= T0(12) && t < T0(17);
    hallRoofs.forEach((r, i) => (r.visible = !cut || (i === 0 && false)));
    hot.forEach(o => { o.p.visible = t >= T0(12) && t < T0(15); o.p.position.y = 0.3 + Math.abs(Math.sin(t * 7 + o.n)) * 0.15; o.p.rotation.y = Math.sin(t * 3 + o.n) * 0.6; });
    show(bHot, t, T0(12) + 0.5, T0(13), 0.35);
    channels.forEach((c, i) => { const k = prog(t, T0(14) + 0.3 + i * 0.35, 2.2, ease.inOut); c.w.visible = k > 0.001; c.w.scale.z = Math.max(0.001, k * c.len); });
    const wet = prog(t, T0(14) + 2.4, 0.6);
    ringWater.visible = wet > 0; ringWater.scale.y = Math.max(0.05, wet);
    bowlWater.visible = wet > 0;
    const jetOn = t >= T0(14) + 2.6;
    jets.forEach(j => {
      j.m.visible = jetOn && !(t >= gusT + 1.5 && t < gusT + 3.0 && j.L === gusLion);
      if (!j.m.visible) return;
      const u = ((t * 1.6 + j.n / 5) % 1), a = j.L.userData.a, r = 1.55 + 0.95 + u * 1.0;
      j.m.position.set(LC.x + Math.cos(a) * r, 1.06 + 0.35 * u - 1.1 * u * u, LC.z + Math.sin(a) * r);
    });
    topJet.forEach(j => { j.m.visible = jetOn; const u = ((t * 1.2 + j.n / 10) % 1), a = j.n / 10 * Math.PI * 2; j.m.position.set(LC.x + Math.cos(a) * u * 1.2, 3.1 + 1.4 * u - 2.2 * u * u, LC.z + Math.sin(a) * u * 1.2); });
    lionsPeople.forEach(o => { o.p.visible = t >= T0(14) && t < T0(19); const [x, z] = ringPt(o.s0 + t * o.v); o.p.position.set(x + 1.2, 0.3, z + (z > -5 ? 1.3 : -1.3)); });

    // S15 lions bounce, columns rise one by one with a counter
    lions.forEach((L, k) => { const b = prog(t, t12 - 0.3 + k * 0.08, 0.35, ease.linear); L.scale.setScalar(1 + 0.35 * Math.sin(b * Math.PI)); });
    show(lbl12, t, t12, t124 - 0.5, 0.4);
    const colK = n => prog(t, t124 - 0.6 + n * 0.022, 0.3, ease.out);
    columns.forEach((c, n) => { const k = t >= T0(15) ? colK(n) : 0; c.visible = k > 0.001 || t >= T0(16); c.scale.set(1, Math.max(0.001, t >= T0(16) ? 1 : k), 1); });
    const nCols = columns.filter((c, n) => colK(n) > 0.5).length;
    lbl124.visible = t >= t124 - 0.4 && t < T0(16); if (lbl124.visible) { pop(lbl124, t, t124 - 0.4); lbl124.userData.set(`${nCols} COLUMNS`); }
    band.visible = t >= T0(16); gRoof.visible = t >= T0(17);

    // S16 Gus: lands on a lion's head, leans in, gets blasted by the jet, tumbles back soaked
    const lw = lionWorld(), la = gusLion.userData.a, out = V(Math.cos(la), 0, Math.sin(la));
    let gOn = false;
    if (t >= gusT - 0.2 && t < T0(17)) {
      gOn = true; gus.scale.setScalar(0.75);
      const head = lw.clone().addScaledVector(out, 0.9).add(V(0, 0.95, 0));
      if (t < gusT + 1.2) { const k = prog(t, gusT - 0.2, 1.4, ease.out); gus.position.copy(head).addScaledVector(out, lerp(9, 0, k)).add(V(0, lerp(5, 0, k), 0)); gus.rotation.set(0, Math.atan2(out.z, -out.x), 0); gus.userData.flap(t, k < 0.97); }
      else if (t < gusT + 1.7) { gus.position.copy(head); gus.rotation.set(0, Math.atan2(out.z, -out.x), 0); gus.rotateZ(-0.6 * prog(t, gusT + 1.2, 0.3)); gus.userData.flap(t, false); }
      else { const k = prog(t, gusT + 1.7, 1.2, ease.out); gus.position.copy(head).addScaledVector(out, -lerp(0, 2.6, k)).add(V(0, 2.4 * Math.sin(k * Math.PI) - k * 0.5, 0)); gus.rotation.set(0, Math.atan2(out.z, -out.x), 0); gus.rotateZ(k * Math.PI * 2 * (k < 0.85 ? 1 : 0)); gus.userData.flap(t, k < 0.9); }
    }
    // the blast: thick burst from the mouth upward into Gus
    jets.filter(j => j.L === gusLion).forEach((j, n) => {
      if (!(t >= gusT + 1.5 && t < gusT + 3.0)) return; j.m.visible = true;
      const u = ((t * 3 + n / 5) % 1); j.m.position.copy(lw).addScaledVector(out, 0.95 + u * 0.3).add(V(0, 0.66 + u * 1.2, 0)).sub(V(0, Y, 0)); j.m.scale.setScalar(2.2);
    });
    show(bPfft, t, gusT + 1.9, T0(17), 0.3); bPfft.position.copy(gus.position).add(V(0, 0.7, 0));

    // S17 plaster lace stamped onto the wall, a mould moving panel to panel
    const pT0 = T0(17) + 0.3, pDur = D(17) - 0.6, pN = panels.length;
    panels.forEach((p, n) => { const ta = pT0 + n / pN * pDur; const show_ = t >= ta || t >= T0(18); p.visible = show_ && t >= pT0 - 0.01; if (p.visible && t < T0(18)) { const k = prog(t, ta, 0.25, ease.back); p.scale.set(Math.max(0.01, k), Math.max(0.01, k), 1); } else p.scale.set(1, 1, 1); });
    mould.visible = t >= pT0 && t < T0(18);
    if (mould.visible) {
      const f = (t - pT0) / pDur * pN, idx = Math.min(pN - 1, Math.floor(f)), p = panels[idx], ph = f % 1;
      // press flat against the panel for the first 30 % of each step, then lift up and away (face tilted to camera) so the panel shows
      const lift = ease.inOut(clamp((ph - 0.3) / 0.4)), press = ph < 0.3 ? Math.sin(ph / 0.3 * Math.PI) : 0;
      mould.position.set(p.position.x + 0.9 * lift, p.position.y + 2.6 * lift, 5.47 - 0.2 - 0.25 * (1 - press) - 0.9 * lift);
      mould.rotation.set(2.2 * lift, 0, 0);
    }

    // S18 muqarnas dome assembles tier by tier
    const dT0 = T0(18) + 0.1, dDur = D(18) - 1.0, cells = dome.userData.cells;
    if (t >= T0(17) && t < T0(19) + 0.05) {
      cells.forEach((c, i) => { const ta = dT0 + (c.k / 11) * dDur + (i % 7) * 0.03; const k = t < T0(18) ? 0 : prog(t, ta, 0.35, ease.out); dome.userData.set(i, Math.max(0.001, k), (1 - k) * 3); });
    } else cells.forEach((c, i) => dome.userData.set(i, 1, 0));
    dome.instanceMatrix.needsUpdate = true;
    dome.userData.cap.visible = t < T0(18) || t >= dT0 + dDur;
    domeLight.intensity = t >= T0(18) && t < T0(19) ? 40 : 0;
    show(lbl5k, t, t5k, T0(19), 0.4);

    // S19-S20 reveal + Gus on the Comares tower
    show(title, t, T0(19) + 0.6, T0(20) + 0.2, 0.5);
    show(sub, t, T0(19) + 1.1, T0(20) + 0.2, 0.5);
    if (t >= T0(19) + 0.8) {
      gOn = true; gus.scale.setScalar(3.2); const k = prog(t, T0(19) + 0.8, 2.4, ease.out);
      const top = V(MX, Y + 27.2, 30);
      gus.position.set(top.x + lerp(-60, 0, k), top.y + lerp(30, 0, k), top.z + lerp(60, 0, k)); gus.rotation.set(0, -0.9 + Math.sin(t * 2) * 0.12 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    show(bNext, t, T0(20) + 0.5, 1e9, 0.4);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const Wv = (x, y, z) => [x, y + Y, z];
  // S0 hook: race up the dry slope from the river towards the bare ridge
  dir.follow(0, (t, u) => {
    const k = ease.cruise(u), x = lerp(-300, -150, k), z = lerp(140, 131, k), y = R(x) + lerp(7, 42, ease.inOut(u));
    const lk = ease.inOut(clamp(u * 1.3));
    return { pos: [x, y, z], look: [lerp(x + 70, -70, lk), lerp(R(x) + 2, Y + 6, lk), lerp(132, 0, lk)] };
  });
  // S1 walls rise: wide orbit from the north
  dir.add({ t0: T0(1), orbit: { center: [-40, Y, -10], radius: 260, radius2: 210, height: 95, height2: 70, a0: -0.55, a1: 0.15, lookY: 0 }, push: 0 });
  // S2 dry court
  dir.add({ t0: T0(2), from: { pos: Wv(MX + 6, 13, 17), look: Wv(MX, 1, -6) }, to: { pos: Wv(MX + 3, 5, 6), look: Wv(MX - 1, 1.5, -7) }, push: 0.05 });
  // S3-S4 drop down the slope to the carriers
  dir.follow(T0(3), (t, u) => {
    const hp = carrierPos(0.55 + (t - T0(3)) * 0.008), k = ease.inOut(clamp(u * 1.35));
    const pos = V(lerp(-45, hp.x + 7, k), lerp(Y + 22, hp.y + 3.4, k), lerp(30, hp.z + 6, k));
    const look = V(lerp(-70, hp.x, k), lerp(20, hp.y + 1.6, k), lerp(115, hp.z, k));
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S5-S6 fly up the valley to the dam
  dir.add({ t0: T0(5), from: { pos: [170, 96, 168], look: [330, 75, 120] }, to: { pos: [DAM_X - 26, R(DAM_X) + 13, 152], look: [DAM_X, R(DAM_X) + 3, 133] }, ease: ease.inOut, push: 0, drift: 0.2 });
  // S7 chase the water front
  dir.follow(T0(7), (t, u) => {
    const fd = PL * prog(t, front0, front1 - front0, ease.linear), p = alongPath(path, fd), ahead = alongPath(path, fd + 40);
    const lift = 12 * clamp((175 - p.x) / 40);
    return { pos: [p.x + 16, p.y + 9 + lift, p.z + 14], look: [ahead.x, ahead.y - 1, ahead.z] };
  });
  // S8 noria orbit
  dir.add({ t0: T0(8), orbit: { center: [NX, NY + 3, NZ - 4], radius: 20, radius2: 13, height: 7, height2: 4, a0: 0.9, a1: 2.0, lookY: 1 }, push: 0 });
  // S9-S10 over the wall into the Court of the Myrtles, pool fills
  dir.add({ t0: T0(9), from: { pos: Wv(-80, 45, 70), look: Wv(MX, 0, 0) }, to: { pos: Wv(MX + 6, 10, -14), look: Wv(MX - 1, 1, 8) }, ease: ease.inOut, push: 0, drift: 0.15 });
  // S11 low over the mirror pool towards Comares
  dir.add({ t0: T0(11), from: { pos: Wv(MX + 2.2, 3.0, -16.5), look: Wv(MX, 1, 14) }, to: { pos: Wv(MX - 1.5, 1.8, 3), look: Wv(MX, 4, 20) }, push: 0, drift: 0.3 });
  // S12 heat: cutaway over the Lions halls
  dir.add({ t0: T0(12), from: { pos: Wv(58, 54, -52), look: Wv(25, 0, -6) }, to: { pos: Wv(31, 28, -27), look: Wv(25, 0, 1) }, push: 0, drift: 0.55 });
  // S13-S14 channels fill
  dir.add({ t0: T0(13), from: { pos: Wv(62, 30, -5), look: Wv(25, 0, -5) }, to: { pos: Wv(37, 9, -5), look: Wv(25, 0.5, -5) }, ease: ease.linear, push: 0, drift: 0.3 });
  dir.add({ t0: T0(14), orbit: { center: [LC.x, Y, LC.z], radius: 16, radius2: 13, height: 12, height2: 14, a0: 1.5, a1: 2.45, lookY: 0 }, push: 0 });
  // S15 lions + columns
  dir.add({ t0: T0(15), orbit: { center: [LC.x, Y, LC.z], radius: 9, radius2: 15, height: 2.6, height2: 6.5, a0: 2.2, a1: 1.1, lookY: 1.8 }, push: 0 });
  // S16 Gus at the lion
  const gl = lionWorld(), ga = gusLion.userData.a, go = V(Math.cos(ga), 0, Math.sin(ga)), gside = V(-go.z, 0, go.x);
  dir.add({ t0: T0(16), from: { pos: gl.clone().addScaledVector(go, 6).addScaledVector(gside, 3).add(V(0, 2.6, 0)).toArray(), look: gl.clone().add(V(0, 1.0, 0)).toArray() },
    to: { pos: gl.clone().addScaledVector(go, 3.4).addScaledVector(gside, 1.4).add(V(0, 1.6, 0)).toArray(), look: gl.clone().add(V(0, 1.3, 0)).toArray() }, push: 0, drift: 0.2 });
  // S17 slide along the gallery wall as the plaster goes on
  dir.follow(T0(17), (t, u) => {
    const pT0 = T0(17) + 0.3, pDur = D(17) - 0.6, mx = lerp(9.3, 40.5, clamp((t - pT0) / pDur));
    // establishing move: from the open court (wall, arcade, floor, people) dolly into the gallery, then track the stamping
    const gp = V(Math.max(13, mx - 5.5), 3.2 + 0.4 * Math.sin(u * 3), 3.0), gl = V(Math.max(17.5, mx - 0.8), 3.5, 5.5);
    const k = ease.inOut(clamp((t - T0(17)) / 1.9));
    const pos = V(lerp(19, gp.x, k), lerp(4.6, gp.y, k), lerp(-8.5, gp.z, k)), look = V(lerp(15, gl.x, k), lerp(3.2, gl.y, k), lerp(5.5, gl.z, k));
    return { pos: Wv(pos.x, pos.y, pos.z), look: Wv(look.x, look.y, look.z) };
  });
  // S18 look up into the dome, turning
  dir.add({ t0: T0(18), orbit: { center: [SIS.cx, Y, SIS.cz], radius: 2.4, radius2: 1.4, height: 1.6, height2: 2.4, a0: 0, a1: 2.4, lookY: 16 }, push: 0, fov: 72 });
  // S19-S20 golden reveal from the Albaicin, pushing in on Gus atop Comares
  dir.add({ t0: T0(19), from: { pos: [-150, 150, 360], look: [-10, Y + 25, 0] }, to: { pos: [MX - 9, Y + 32, 46], look: [MX, Y + 28, 30] }, ease: ease.inOut, push: 0, drift: 0.25 });

  // HUD labels: pinned to fixed screen spots, clear of the caption band (42-58 % of frame height)
  const hud = [[lblAce, 0, 0.62, 30], [lbl5k, 0, 0.6, 6], [title, 0, 0.66, 60], [sub, 0, 0.36, 60], [lbl34, 0, 0.62, 12], [lbl45, 0.45, 0.68, 12], [bHot, 0.15, -0.62, 30]];
  const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const applyBase = dir.apply.bind(dir);
  dir.apply = t => {
    const i = applyBase(t);
    camera.updateMatrixWorld(); camera.getWorldDirection(_f);
    _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1);
    for (const [o, fx, fy, d] of hud) {
      if (!o.visible) continue;
      const half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      o.position.copy(camera.position).addScaledVector(_f, d).addScaledVector(_r, fx * half).addScaledVector(_u, fy * half);
      const bs = o.userData.baseScale, k = o.scale.x / bs.x, h = o.userData.hudH || (o.userData.hudH = bs.y);
      // keep a fixed on-screen size: label height = hudFrac of the frame
      const want = o.userData.hudFrac * 2 * half; o.scale.set(bs.x / bs.y * want * k, want * k, 1);
    }
    return i;
  };
  lblAce.userData.hudFrac = 0.09; lbl5k.userData.hudFrac = 0.075; title.userData.hudFrac = 0.13; sub.userData.hudFrac = 0.055; lbl34.userData.hudFrac = 0.1; lbl45.userData.hudFrac = 0.09; bHot.userData.hudFrac = 0.1;
  dir.punch([T0(2), T0(5), T0(13), tSix, t34, t45, t12, t124, t5k, gusT + 1.6, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(2) + 0.15, tSix, t34, t45, t12, t124 - 0.4, t5k, T0(19) + 0.6, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(6) + 0.6, type: 'thud' }, { t: T1(7) - 0.3, type: 'ding' }, { t: T0(14) + 2.6, type: 'ding' }, { t: gusT + 1.6, type: 'thud' }, { t: gusT + 1.9, type: 'pop' }, { t: T1(18) - 0.6, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`alhambra: channel ${PL.toFixed(0)} m, ${panels.length} panels, ${dome.userData.cells.length} dome cells, ${hw.length} houses`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
