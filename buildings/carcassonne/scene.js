// Cité de Carcassonne — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { mergeGeometries } from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
import { fm, stoneTex, speckTex, texMat, ell, nrmE, onE, tanE, prismGeo, withFollow, bandGuard } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const shadowed = m => { m.castShadow = m.receiveShadow = true; return m; };

  // ---------------- dimensions ----------------
  const Y0 = 22;                                    // hilltop level (the lists)
  const OA = 128, OB = 88, OT = 2.4, OH = 9;         // outer wall ellipse, thickness, height
  const IA = 104, IB = 68, IT = 3, IH = 17;          // inner wall (taller)
  const TY = 27;                                    // town terrace level inside the inner wall
  const NO = 80, NI = 72;                           // wall segments

  // ---------------- colours / materials ----------------
  const RED = 0xff3b2e, GLOW = 0xffe04a, TILE = 0xc4623f, SLATE = 0x5b6573, WOOD = 0x8a5a33;
  const stoneT = stoneTex(rng, [214, 196, 160], 4, 4); stoneT.repeat.set(3, 3);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: stoneT, roughness: 0.92 });
  const towerT = stoneTex(rng, [208, 190, 154], 7, 4); towerT.repeat.set(5, 4);
  const towerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: towerT, roughness: 0.92 });
  const merlonMat = new THREE.MeshStandardMaterial({ color: 0xd8c8a6, roughness: 0.9 });
  const decayCol = new THREE.Color(0x8f8576), white = new THREE.Color(0xffffff), merlCol = new THREE.Color(0xd8c8a6);
  const darkMat = fm(kit, 0x2a2420), tileMat = fm(kit, TILE), slateMat = fm(kit, SLATE), woodMat = fm(kit, WOOD), woodDark = fm(kit, 0x5e3b22);

  // ---------------- ground ----------------
  const grassT = speckTex(rng, '#8fbf62', ['#7fb055', '#9ccb6e', '#86b85b', '#a7c977', '#7aa650'], 18, { seed: 5, n: 700, rmin: 4, rmax: 16, stripes: 5 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), texMat(grassT)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  grassT.repeat.set(3000 / 18, 3000 / 18);
  // the hill (elliptical frustum) + its flat top
  const hillT = speckTex(rng, '#a9b96e', ['#98aa60', '#b8c47c', '#8fa35a', '#c2c08a'], 12, { seed: 9, n: 600, rmin: 3, rmax: 12 }); hillT.repeat.set(36, 4);
  const hillGeo = new THREE.CylinderGeometry(150, 300, Y0, 72, 1, true); hillGeo.scale(1, 1, 0.7);
  const hill = shadowed(new THREE.Mesh(hillGeo, texMat(hillT))); hill.position.y = Y0 / 2; scene.add(hill);
  const topT = speckTex(rng, '#c9b98d', ['#bba97a', '#d6c79c', '#b5a77d', '#c2b382'], 10, { seed: 12, n: 600, rmin: 3, rmax: 10 });
  topT.repeat.set(1 / 10, 1 / 10);
  const topShape = new THREE.Shape(); topShape.absellipse(0, 0, 150, 105, 0, Math.PI * 2, false, 0);
  const top = new THREE.Mesh(new THREE.ShapeGeometry(topShape, 64), texMat(topT)); top.rotation.x = -Math.PI / 2; top.position.y = Y0; top.receiveShadow = true; scene.add(top);
  // town terrace inside the inner wall
  const terGeo = new THREE.CylinderGeometry(IA - 0.5, IA + 1, TY - Y0, 72, 1); terGeo.scale(1, 1, IB / IA);
  const terrace = shadowed(new THREE.Mesh(terGeo, texMat(topT))); terrace.position.y = (TY + Y0) / 2; scene.add(terrace);

  // river (west), modern lower town, roads, cars
  const water = new THREE.Mesh(new THREE.PlaneGeometry(34, 3000), kit.mat(0x6aaecb, { roughness: 0.3, metalness: 0.1 })); water.rotation.x = -Math.PI / 2; water.position.set(-372, 0.15, 0); scene.add(water);
  kit.box(scene, [44, 1.2, 8], 0xc9b79a, [-372, 2.4, -20]);                     // old bridge
  for (let k = -2; k <= 2; k++) kit.box(scene, [2.4, 2.4, 8.4], 0xb5a385, [-372 + k * 8, 0, -20]);
  kit.city(scene, [-820, -360, -420, 360], { seed: 21, minH: 6, maxH: 22, cell: 22, fill: 0.75 });
  kit.box(scene, [10, 0.12, 3000], 0x8c8f94, [-340, 0, 0]);                       // riverside road
  const cars = [];
  for (let n = 0; n < 16; n++) cars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7], 0), z0: -600 + n * 80, v: (n % 2 ? -1 : 1) * (11 + (n % 3) * 2), x: -340 + (n % 2 ? -2.3 : 2.3) });
  on(t => cars.forEach(c => { const z = -700 + ((c.z0 + 700 + c.v * t) % 1400 + 1400) % 1400; c.c.position.set(c.x, 0.05, z); c.c.rotation.y = c.v > 0 ? -Math.PI / 2 : Math.PI / 2; }));
  // road from the east gate down the hill and around the base
  const ramp = kit.box(scene, [Math.hypot(150, Y0) + 2, 0.4, 8], 0xb8a27a, [225, Y0 / 2 - 0.2, 0], { center: true }); ramp.rotation.z = -Math.atan2(Y0, 150); ramp.position.y = Y0 / 2 + 0.25;
  kit.box(scene, [22, 0.14, 8], 0xb8a27a, [140, Y0, 0]);
  kit.box(scene, [9, 0.12, 3000], 0xb8a27a, [380, 0, 0]);
  kit.box(scene, [84, 0.12, 8], 0xb8a27a, [340, 0, 0]);
  kit.box(scene, [3000, 0.12, 8], 0xb8a27a, [0, 0, 330]);                       // vineyard road (south)

  // ---------------- vineyards (instanced rows; the hook flies low over them) ----------------
  const inHill = (x, z, m = 8) => (x * x) / ((300 + m) ** 2) + (z * z) / ((210 + m) ** 2) < 1;
  const vineGeo = new THREE.BoxGeometry(3.6, 1.1, 0.9); vineGeo.translate(0, 0.55, 0);
  const vineData = [];
  for (let z = 216; z < 640; z += 2.6) for (let x = -260; x < 260; x += 4.4) {
    if (inHill(x, z) || Math.abs(z - 330) < 6) continue;
    vineData.push([x + ((z * 7) % 3) * 0.4, z]);
  }
  for (let z = -640; z < 640; z += 2.6) for (let x = 312; x < 520; x += 4.4) { if (inHill(x, z) || Math.abs(x - 380) < 6 || Math.abs(z) < 6 || Math.abs(z - 330) < 6) continue; vineData.push([x, z]); }
  const vines = new THREE.InstancedMesh(vineGeo, kit.mat(0xffffff), vineData.length);
  const vcols = [0x3c7428, 0x4c8832, 0x346a24, 0x5a9438].map(c => new THREE.Color(c)), d0 = new THREE.Object3D();
  vineData.forEach(([x, z], n) => { d0.position.set(x, 0, z); d0.scale.set(1, 0.8 + ((n * 13) % 7) * 0.06, 1); d0.updateMatrix(); vines.setMatrixAt(n, d0.matrix); vines.setColorAt(n, vcols[n % 4]); });
  vines.castShadow = true; vines.receiveShadow = true; scene.add(vines);
  // soil stripes between the rows (dark lines, cheap extra detail)
  const soil = new THREE.InstancedMesh(new THREE.BoxGeometry(520, 0.06, 1.5), kit.mat(0xd4b27e), 170);
  let ns = 0; for (let z = 217.3; z < 640 && ns < 170; z += 2.6) { d0.position.set(0, 0.03, z); d0.scale.set(1, 1, 1); d0.updateMatrix(); soil.setMatrixAt(ns++, d0.matrix); } soil.count = ns; scene.add(soil);
  // trees
  const rT = rng(3);
  for (let n = 0; n < 220; n++) {
    const x = -330 + rT() * 900, z = -700 + rT() * 1400;
    if (inHill(x, z, 4) || (z > 205 && z < 650 && x > -270 && x < 270) || (x > 300 && x < 530)) continue;
    if (Math.abs(z) < 12 && x > 300) continue;
    kit.tree(scene, [x, 0, z], 1.6 + rT() * 1.6);
  }
  // carts + walkers on the vineyard road (hook)
  function cart(color) {
    const g = new THREE.Group();
    kit.box(g, [4, 1.2, 2.2], color, [0, 0.8, 0]); kit.box(g, [4.2, 0.25, 2.4], 0x6b4b2e, [0, 2.0, 0]);
    for (const s of [1, -1]) { const w = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.25, 10), kit.mat(0x4a3622))); w.rotation.x = Math.PI / 2; w.position.set(-0.4, 0.8, 1.2 * s); g.add(w); }
    const horse = new THREE.Group(); horse.position.set(3.6, 0, 0); g.add(horse);
    kit.box(horse, [2.4, 1.1, 0.8], 0x6e4a2f, [0, 1.3, 0]); kit.box(horse, [0.9, 1.0, 0.5], 0x6e4a2f, [1.3, 1.9, 0]);
    const legs = []; for (const [dx, dz] of [[0.9, 0.3], [0.9, -0.3], [-0.9, 0.3], [-0.9, -0.3]]) legs.push(kit.box(horse, [0.22, 1.3, 0.22], 0x4d3320, [dx, 0, dz]));
    g.userData.legs = legs; scene.add(g); return g;
  }
  const carts = [];
  for (let n = 0; n < 10; n++) carts.push({ g: cart([0xa2753f, 0x8a5a33, 0xc0904f][n % 3]), x0: -400 + n * 80, v: (n % 2 ? -1 : 1) * (5 + (n % 3)), z: 330 + (n % 2 ? -2.2 : 2.2) });
  const walkers = [];
  for (let n = 0; n < 30; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), x0: -420 + n * 29, v: (n % 2 ? -1 : 1) * (1.4 + (n % 4) * 0.3), z: 330 + ((n % 3) - 1) * 3.3 });
  on(t => {
    carts.forEach(c => { const x = -420 + ((c.x0 + 420 + c.v * t) % 840 + 840) % 840; c.g.position.set(x, 0, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; c.g.userData.legs.forEach((l, k) => (l.rotation.z = Math.sin(t * 9 + k * 1.6) * 0.35)); });
    walkers.forEach((w, n) => { const x = -420 + ((w.x0 + 420 + w.v * t) % 840 + 840) % 840; w.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.12, w.z); });
  });

  // ---------------- the town on the terrace (merged houses) ----------------
  const CASTLE = { x: -68, z: 0, w: 36, d: 26 };
  const inCastleZone = (x, z) => Math.abs(x - CASTLE.x) < CASTLE.w / 2 + 9 && Math.abs(z - CASTLE.z) < CASTLE.d / 2 + 9;
  const colorGeo = (g, c) => { const col = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g.index ? g.toNonIndexed() : g; };
  const hW = [], hR = [], rH = rng(17), houses = [];
  for (let n = 0; n < 900 && houses.length < 150; n++) {
    const x = (rH() * 2 - 1) * 92, z = (rH() * 2 - 1) * 58;
    if ((x * x) / (90 * 90) + (z * z) / (55 * 55) > 1 || inCastleZone(x, z) || (Math.abs(z) < 5 && x > 30)) continue;
    const w = 5 + rH() * 4, d = 4.5 + rH() * 2.5, h = 4 + rH() * 4, ry = (rH() < 0.5 ? 0 : Math.PI / 2) + (rH() - 0.5) * 0.25;
    if (houses.some(o => Math.hypot(o.x - x, o.z - z) < (o.r + Math.max(w, d) * 0.55))) continue;
    houses.push({ x, z, r: Math.max(w, d) * 0.55 });
    const m = new THREE.Matrix4().compose(V3(x, TY, z), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), ry), V3(1, 1, 1));
    const wg = new THREE.BoxGeometry(w, h, d); wg.translate(0, h / 2, 0); wg.applyMatrix4(m); hW.push(colorGeo(wg, [0xefe2c8, 0xe6d3b0, 0xf3ead8, 0xdcc6a0][n % 4]));
    const rg = prismGeo(w + 0.4, d + 0.6, 2.2 + rH()); rg.translate(0, h, 0); rg.applyMatrix4(m); hR.push(colorGeo(rg, [0xc4623f, 0xb8553a, 0xcf7048][n % 3]));
  }
  const vcMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });
  const townW = shadowed(new THREE.Mesh(mergeGeometries(hW), vcMat)), townR = shadowed(new THREE.Mesh(mergeGeometries(hR), vcMat));
  scene.add(townW, townR);
  const townsfolk = [];
  for (let n = 0; n < 40; n++) { const a = n * 2.4; townsfolk.push({ p: kit.person(scene, [0, TY, 0], 1), a, r: 20 + (n % 7) * 9, v: (n % 2 ? 1 : -1) * 0.02 }); }
  on(t => townsfolk.forEach((f, n) => { const a = f.a + f.v * t * 6; let x = Math.cos(a) * f.r * 1.3, z = Math.sin(a) * f.r * 0.62; if (inCastleZone(x, z)) x += 30; f.p.position.set(x, TY + Math.abs(Math.sin(t * 7 + n)) * 0.1, z); }));

  // ---------------- wall rings ----------------
  function ring(a, b, N, T, H, skip) {
    const grp = new THREE.Group(); grp.position.y = Y0; scene.add(grp);
    const segs = [], merl = [];
    for (let k = 0; k < N; k++) {
      if (skip(k)) continue;
      const t0 = (k / N) * Math.PI * 2, t1 = ((k + 1) / N) * Math.PI * 2, p0 = ell(a, b, t0), p1 = ell(a, b, t1);
      const mx = (p0[0] + p1[0]) / 2, mz = (p0[1] + p1[1]) / 2, dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz) + 0.35;
      const piv = new THREE.Group(); piv.rotation.order = 'YXZ'; piv.position.set(mx, 0, mz); piv.rotation.y = Math.atan2(-dz, dx); grp.add(piv);
      const lz = V3(Math.sin(piv.rotation.y), 0, Math.cos(piv.rotation.y)), n = nrmE(a, b, (t0 + t1) / 2), s = Math.sign(lz.x * n[0] + lz.z * n[1]) || 1;
      const m = shadowed(new THREE.Mesh(new THREE.BoxGeometry(L, H, T), stoneMat)); m.position.y = H / 2; piv.add(m);
      const seg = { k, piv, mesh: m, s, th: (t0 + t1) / 2, L, decay: 0, fall: 0 };
      segs.push(seg);
      for (let x = -L / 2 + 1.0; x < L / 2 - 0.4; x += 2.3) merl.push({ seg, off: V3(x, H + 0.65, s * (T / 2 - 0.45)) });
    }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 1.3, 0.9), merlonMat, merl.length); im.castShadow = true; grp.add(im);
    return { grp, segs, merl, im, a, b, T, H };
  }
  const OUT = ring(OA, OB, NO, OT, OH, k => k === 0 || k === NO - 1);
  const INN = ring(IA, IB, NI, IT, IH, k => k === 0 || k === NI - 1);
  const rM = rng(44);
  [OUT, INN].forEach(R => { R.segs.forEach(s => (s.decay = rM())); R.merl.forEach(m => { m.drop = rM(); m.spin = (rM() - 0.5) * 2; }); });
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  function setMerlons(R, crumble) {
    R.merl.forEach((m, i) => {
      const seg = m.seg; seg.piv.updateMatrix();
      const gone = seg.hidden ? 1 : 0;
      const fallK = crumble > 0 ? clamp((crumble - m.drop * 0.6) / 0.4) : 0;
      _p.copy(m.off); _p.y = _p.y * seg.mesh.scale.y - fallK * (R.H + 0.6) * 0.9; _p.z += fallK * seg.s * 2.4;
      _e.set(fallK * m.spin * 1.4, 0, fallK * m.spin); _q.setFromEuler(_e);
      const sc = gone ? 0.0001 : 1; _s.set(sc, sc, sc);
      _m4.compose(_p, _q, _s).premultiply(seg.piv.matrix); R.im.setMatrixAt(i, _m4);
    });
    R.im.instanceMatrix.needsUpdate = true;
  }
  // gatehouse in the outer wall (east, th = 0) with a see-through passage + two portcullises
  const gate = new THREE.Group(); OUT.grp.add(gate); gate.position.set(OA, 0, 0);
  for (const s of [1, -1]) kit.box(gate, [10, 12, 4.5], 0, [0, 0, s * 4.75], { material: towerMat });
  kit.box(gate, [10, 5, 5.2], 0, [0, 7, 0], { material: towerMat });
  kit.box(gate, [10.2, 0.3, 5.0], 0, [0, 6.9, 0], { material: darkMat });
  function portcullis() {
    const g = new THREE.Group();
    for (let k = -2; k <= 2; k++) kit.box(g, [0.25, 7.2, 0.25], 0x3b3633, [0, 0, k * 1.0]);
    for (let k = 0; k < 6; k++) kit.box(g, [0.25, 0.22, 5.0], 0x3b3633, [0, 0.4 + k * 1.3, 0]);
    for (let k = -2; k <= 2; k++) { const sp = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.6, 5), kit.mat(0x3b3633))); sp.rotation.z = Math.PI; sp.position.set(0, -0.25, k); g.add(sp); }
    gate.add(g); return g;
  }
  const pc1 = portcullis(), pc2 = portcullis(); pc1.position.x = 5.3; pc2.position.x = -3.0;
  // inner gate (dark arch)
  const igate = new THREE.Group(); INN.grp.add(igate); igate.position.set(IA, 0, 0);
  kit.box(igate, [5, 16, 13], 0, [0, 0, 0], { material: towerMat }); kit.box(igate, [5.2, 6.5, 4.4], 0, [0.1, 0, 0], { material: darkMat });

  // ---------------- towers ----------------
  const towers = [], flags = [];
  const flagGeo = new THREE.PlaneGeometry(2.0, 1.1, 4, 1); flagGeo.translate(1.0, 0, 0);
  const flagMats = [0xd63a2c, 0xf2c14e].map(c => new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.8 }));
  function tower(R, th, rad, h, opts = {}) {
    const g = new THREE.Group(); scene.add(g);
    const body = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.04, h, 18), towerMat)); body.position.y = h / 2; g.add(body);
    const par = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(rad + 0.35, rad + 0.35, 1.4, 18), merlonMat)); par.position.y = h - 0.7; g.add(par);
    const n = nrmE(R.a, R.b, th), out = Math.atan2(n[0], n[1]);
    for (const [dy, da] of [[0.45, 0], [0.7, 0.7], [0.7, -0.7], [0.3, 1.3], [0.3, -1.3]]) {      // arrow slits
      const sl = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.8, 0.4), darkMat); const a = out + da;
      sl.position.set(Math.sin(a) * (rad + 0.02), h * dy, Math.cos(a) * (rad + 0.02)); sl.rotation.y = a; g.add(sl);
    }
    const tile = shadowed(new THREE.Mesh(new THREE.ConeGeometry(rad + 0.6, 2.4, 18), tileMat)); tile.position.y = h + 1.2; g.add(tile);
    const sH = opts.slateH ?? rad * 1.9;
    const slate = shadowed(new THREE.Mesh(new THREE.ConeGeometry(rad + 0.8, sH, 18), slateMat)); slate.position.y = h + sH / 2; slate.visible = false; g.add(slate);
    const flag = new THREE.Group(); flag.position.y = sH / 2 - 0.2; slate.add(flag);
    kit.rod(flag, [0, 0, 0], [0, 3.2, 0], 0.07, 0, { material: darkMat });
    const fl = new THREE.Mesh(flagGeo, flagMats[towers.length % 2]); fl.position.set(0, 2.6, 0); flag.add(fl); flags.push(fl);
    const hoard = new THREE.Group(); hoard.position.y = h - 1.2; g.add(hoard);
    const hw = new THREE.Mesh(new THREE.CylinderGeometry(rad + 1.5, rad + 1.5, 2.6, 18, 1, true), fm(kit, WOOD, { side: THREE.DoubleSide })); hw.material.side = THREE.DoubleSide; hw.castShadow = true; hw.position.y = 1.0; hoard.add(hw);
    for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; kit.box(hoard, [0.3, 3.2, 0.3], 0, [Math.sin(a) * (rad + 1.55), -0.4, Math.cos(a) * (rad + 1.55)], { material: woodDark }); }
    const hr = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(rad + 2.1, rad + 1.6, 1.1, 18, 1, true), woodDark)); hr.position.y = 2.75; hr.material.side = THREE.DoubleSide; hoard.add(hr);
    hoard.visible = false;
    const proj = opts.proj ?? rad * 0.85;
    const T = { g, R, th, rad, h, tile, slate, hoard, sH, outP: onE(R.a, R.b, th, proj, Y0), inP: onE(R.a, R.b, th, -rad * 0.3, Y0), order: 0 };
    towers.push(T); return T;
  }
  const OTW = [], ITW = [];
  for (let i = 1; i < 20; i++) OTW.push(tower(OUT, (i / 20) * Math.PI * 2, 4.4, 13));
  for (const s of [1, -1]) { const T = tower(OUT, s * 0.088, 5.2, 17, { proj: 2.6 }); OTW.push(T); T.gateTower = true; }
  for (let j = 0; j < 32; j++) ITW.push(tower(INN, ((j + 0.5) / 32) * Math.PI * 2, 5, 22, { slateH: 9 }));
  const NT = towers.length;
  const HERO_O = OTW[3];                          // outer tower at th = 4/20 * 2pi (south-east side)
  const HERO_I = ITW[23];                         // inner tower on the north side (Gus's slide)
  const thG = HERO_I.th + 0.075;                  // Gus's spot on the inner wall walk
  const nG = nrmE(IA, IB, thG), inG = V3(-nG[0], 0, -nG[1]);
  const GUS_SPOT = onE(IA, IB, thG, -0.55, Y0 + IH + 0.02);

  // ---------------- castle within the city ----------------
  const castle = new THREE.Group(); castle.position.set(CASTLE.x, TY, CASTLE.z); scene.add(castle);
  const cw = CASTLE.w, cd = CASTLE.d, CH = 14;
  for (const [x, z, w, d] of [[0, cd / 2, cw, 2.4], [0, -cd / 2, cw, 2.4], [cw / 2, 0, 2.4, cd], [-cw / 2, 0, 2.4, cd]]) {
    kit.box(castle, [w, CH, d], 0, [x, 0, z], { material: stoneMat });
    const nM = Math.floor(Math.max(w, d) / 2.3);
    for (let k = 0; k < nM; k++) { const f = (k + 0.5) / nM - 0.5; kit.box(castle, [w > d ? 1.2 : 1.0, 1.3, w > d ? 1.0 : 1.2], 0, [x + (w > d ? f * w : (x > 0 ? 0.7 : -0.7)), CH, z + (w > d ? (z > 0 ? 0.7 : -0.7) : f * d)], { material: merlonMat }); }
  }
  for (const [x, z] of [[cw / 2, cd / 2], [-cw / 2, cd / 2], [cw / 2, -cd / 2], [-cw / 2, -cd / 2], [cw / 2, 0]]) {
    const tw = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.8, 20, 16), towerMat)); tw.position.set(x, 10, z); castle.add(tw);
    const rf = shadowed(new THREE.Mesh(new THREE.ConeGeometry(4.3, 2.2, 16), tileMat)); rf.position.set(x, 21.1, z); castle.add(rf); rf.userData.castleRoof = true;
  }
  kit.box(castle, [14, 22, 10], 0, [-4, 0, -2], { material: towerMat });                    // keep
  const keepRoof = shadowed(new THREE.Mesh(prismGeo(14.6, 10.6, 3), tileMat)); keepRoof.position.set(-4, 22, -2); castle.add(keepRoof);
  kit.box(castle, [3.2, 6, 5], 0, [cw / 2 + 0.3, 0, 0], { material: darkMat });
  const moatMat = kit.mat(0x5fa3c4, { roughness: 0.3, metalness: 0.1, unique: true });
  const moat = new THREE.Group(); castle.add(moat);
  for (const [x, z, w, d] of [[0, cd / 2 + 4, cw + 14, 5], [0, -cd / 2 - 4, cw + 14, 5], [cw / 2 + 4.5, 0, 5, cd + 3], [-cw / 2 - 4.5, 0, 5, cd + 3]]) kit.box(moat, [w, 0.35, d], 0, [x, 0.02, z], { material: moatMat });
  kit.box(moat, [6, 0.5, 4], 0, [cw / 2 + 4.5, 0.4, 0], { material: woodMat });             // bridge over the moat
  castle.visible = false;

  // ---------------- naive-version props: ram + attackers + archers ----------------
  const thB = (14 / NO) * Math.PI * 2;                       // breach (outer wall, segments 13-14)
  const breach = OUT.segs.filter(s => s.k === 13 || s.k === 14);
  const ram = new THREE.Group(); scene.add(ram);
  kit.box(ram, [7, 0.5, 3], 0x6b4b2e, [0, 1.0, 0]);
  const roofR = shadowed(new THREE.Mesh(prismGeo(7.4, 3.8, 2.4), woodMat)); roofR.position.y = 3.4; ram.add(roofR);
  for (const x of [-3.2, 3.2]) for (const z of [-1.4, 1.4]) kit.box(ram, [0.3, 2.6, 0.3], 0x4a3622, [x, 0.9, z]);
  const log = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 9, 10), kit.mat(0x7a5232))); log.rotation.z = Math.PI / 2; log.position.set(1.5, 2.3, 0); ram.add(log);
  for (const x of [-3.6, 3.6]) for (const z of [-1.6, 1.6]) { const w = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.3, 10), kit.mat(0x4a3622))); w.rotation.x = Math.PI / 2; w.position.set(x * 0.8, 0.7, z); ram.add(w); }
  const ramPushers = []; for (let k = 0; k < 4; k++) ramPushers.push(kit.person(ram, [-4.4, 0, -1.2 + k * 0.8]));
  const nB = nrmE(OA, OB, thB), ramDir = Math.atan2(nB[1], -nB[0]);      // ram faces inward (-n)
  ram.rotation.y = ramDir; ram.visible = false;
  const tHit = T0(2) + 1.5;
  const attackers = [], rA = rng(8);
  for (let k = 0; k < 16; k++) attackers.push({ p: kit.person(scene, [0, Y0, 0], 1), lat: (rA() - 0.5) * 10, back: 6 + rA() * 14, th: thB + 0.18 + (rA() - 0.3) * 0.5, ph: rA() * 6, delay: rA() * 0.8 });
  const archers = [];
  for (let k = 0; k < 26; k++) { const th = thB + 0.12 + k * 0.032; archers.push({ p: kit.person(scene, [0, 0, 0], 1), th, pos: onE(IA, IB, th, 0.4, Y0 + IH) }); }
  // arrows raining into the lists (S4)
  const arrows = [], arrowMat = kit.mat(0x3a2a1c);
  for (let k = 0; k < 40; k++) { const a = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 5), arrowMat)); scene.add(a); arrows.push({ a, ph: k * 0.137, th: thB + 0.1 + (k % 13) * 0.06 }); }
  // S5: guard + blind zone + enemies hugging the base
  const thGd = (4.5 / 20) * Math.PI * 2;                  // between outer towers 4 and 5
  const guard = kit.person(scene, [0, 0, 0], 1.15);
  const deadMat = kit.mat(RED, { unique: true, emissive: RED, emissiveIntensity: 0.8, transparent: true, opacity: 0.75 });
  const deadZone = new THREE.Group(); scene.add(deadZone);
  for (let k = -6; k <= 6; k++) { const th = thGd + k * 0.024, p = onE(OA, OB, th, OT / 2 + 2.4, Y0 + 0.08), n = nrmE(OA, OB, th); const b = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 4.4), deadMat); b.position.copy(p); b.rotation.y = Math.atan2(n[0], n[1]); deadZone.add(b); }
  const huggers = []; for (let k = 0; k < 5; k++) { const th = thGd + (k - 2) * 0.03; huggers.push({ p: kit.person(scene, [0, 0, 0], 1), base: onE(OA, OB, th, OT / 2 + 0.9, Y0), ph: k }); }
  // S6: flanking sightlines along the wall face
  const sightMat = kit.mat(GLOW, { unique: true, emissive: GLOW, emissiveIntensity: 1.2 });
  const sights = [];
  const tA = OTW[3], tB = OTW[4];                      // towers either side of the guard spot
  for (const [Tf, Tt] of [[tA, tB], [tB, tA]]) for (const dy of [4, 8]) {
    const from = Tf.outP.clone().setY(Y0 + dy), to = onE(OA, OB, Tt.th, OT / 2 + 1.2, Y0 + dy * 0.5);
    sights.push(kit.rod(scene, from.toArray(), to.toArray(), 0.22, 0, { material: sightMat }));
  }
  sights.forEach(s => (s.visible = false));
  // S8: rocks dropping from the hero tower's hoarding
  const rockMat = fm(kit, 0x8d8378), rocks = [];
  for (let k = 0; k < 10; k++) { const r = shadowed(new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 0), rockMat)); scene.add(r); rocks.push({ r, ph: k * 0.31, a: k * 0.6 }); }
  const hoardMen = []; for (let k = 0; k < 3; k++) hoardMen.push(kit.person(scene, [0, 0, 0], 1));
  const runners = []; for (let k = 0; k < 6; k++) runners.push({ p: kit.person(scene, [0, 0, 0], 1), ph: k * 0.9 });

  // ---------------- S9: arrow-slit cutaway on the plain (north) ----------------
  const SX = 0, SZ = -420, studio = new THREE.Group(); studio.position.set(SX, 0, SZ); scene.add(studio);
  { const fT = grassT.clone(); fT.repeat.set(4, 3); fT.needsUpdate = true; kit.box(studio, [60, 0.5, 40], 0, [0, 0, 0], { material: texMat(fT) }); }
  const wallH = 5.5, half = 12, tt = 2.4, so = 0.3, si = 2.4; const slitMat = fm(kit, 0xdcc9a2);       // wall along x; outside is +z
  const slab = (pts, h, mat) => { const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1]))); const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }); const m = shadowed(new THREE.Mesh(g, mat)); m.rotation.x = -Math.PI / 2; m.position.y = 0.5; studio.add(m); return m; };
  slab([[-half, tt], [-so, tt], [-si, -tt], [-half, -tt]], wallH, stoneMat);
  slab([[so, tt], [half, tt], [half, -tt], [si, -tt]], wallH, stoneMat);
  kit.box(studio, [2 * half, 1.0, 2 * tt], 0, [0, 0.5, 0], { material: slitMat });
  const archer = kit.person(studio, [0, 0.5, -tt - 1.0], 1.2);
  const bow = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.05, 5, 12, Math.PI), kit.mat(0x6b4b2e))); bow.rotation.set(0, Math.PI / 2, Math.PI / 2); bow.position.set(0, 2.1, -tt - 0.6); studio.add(bow);
  const outArrows = [], inArrows = [];
  for (let k = 0; k < 3; k++) { const a = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 5), arrowMat)); a.rotation.x = Math.PI / 2; studio.add(a); outArrows.push(a); }
  for (let k = 0; k < 8; k++) { const a = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 5), kit.mat(0xa13a2a))); a.rotation.x = Math.PI / 2; studio.add(a); inArrows.push({ a, x: (k - 3.5) * 2.6 + 0.9, ph: k * 0.29 }); }
  const enemies = []; for (let k = 0; k < 5; k++) enemies.push(kit.person(studio, [-10 + k * 5, 0.5, 15], 1.1));
  studio.visible = false;

  // ---------------- S10: gate approach walkers ----------------
  const gateWalk = []; for (let k = 0; k < 10; k++) gateWalk.push({ p: kit.person(scene, [0, 0, 0], 1), x0: k * 4.5, z: (k % 3 - 1) * 1.6 });
  const gateCart = cart(0xa2753f);

  // ---------------- S12-S13: decay + restoration props ----------------
  const debris = [], rD = rng(66);
  for (let k = 0; k < 28; k++) { const r = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1, 0.8, 1.2), merlonMat)); scene.add(r); const th = HERO_I.th + (rD() - 0.5) * 0.5; debris.push({ r, th, ph: rD() * 2.5, off: (rD() - 0.5) * 2 }); }
  const scaff = new THREE.Group(); scene.add(scaff); scaff.visible = false;
  const scMat = fm(kit, 0xa77b4b);
  { const c = HERO_I.outP, rr = HERO_I.rad + 1.6;
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; kit.rod(scaff, [c.x + Math.sin(a) * rr, Y0, c.z + Math.cos(a) * rr], [c.x + Math.sin(a) * rr, Y0 + HERO_I.h + 1, c.z + Math.cos(a) * rr], 0.16, 0, { material: scMat }); }
    for (let y = Y0 + 4; y < Y0 + HERO_I.h; y += 4) { const g = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.12, 4, 20), scMat); g.rotation.x = Math.PI / 2; g.position.set(c.x, y, c.z); scaff.add(g); }
    for (let k = -3; k <= 3; k++) { if (!k) continue; const p = onE(IA, IB, HERO_I.th + k * 0.045, -IT / 2 - 1.2, Y0); kit.rod(scaff, [p.x, TY, p.z], [p.x, Y0 + IH + 1, p.z], 0.15, 0, { material: scMat }); }
    for (let y = TY + 3; y < Y0 + IH; y += 3.5) { const a = onE(IA, IB, HERO_I.th - 0.14, -IT / 2 - 1.2, y), b = onE(IA, IB, HERO_I.th + 0.14, -IT / 2 - 1.2, y); kit.rod(scaff, a.toArray(), b.toArray(), 0.13, 0, { material: scMat }); }
  }
  const workers = []; for (let k = 0; k < 8; k++) workers.push({ p: kit.person(scene, [0, 0, 0], 1), th: HERO_I.th + (k - 3.5) * 0.04, lev: k % 3 });
  const flyStones = []; for (let k = 0; k < 14; k++) { const r = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 1.2), merlonMat)); scene.add(r); flyStones.push({ r, th: HERO_I.th + (k - 7) * 0.035, ph: k * 0.23 }); }
  const wreckCarts = [0, 1].map(k => cart(0x8a5a33));

  // ---------------- Gus ----------------
  const GS = 1.4, gus = kit.pigeon(scene, GS); gus.visible = false;
  const apex = HERO_I.outP.clone().setY(Y0 + HERO_I.h + HERO_I.sH);
  const eave = HERO_I.outP.clone().addScaledVector(inG, HERO_I.rad + 0.6).setY(Y0 + HERO_I.h + 0.3);
  const SL0 = T0(16) + 0.2, SL1 = SL0 + 1.0, SL2 = SL1 + 1.15, SL3 = SL2 + 0.6;   // land, slide start, eave, wall walk

  // ---------------- labels ----------------
  const HUD = [];
  const hud = (txt, fy, frac, opt = {}) => { const o = kit.label(scene, txt, [0, 0, 0], 4, opt); HUD.push({ o, fy, frac }); o.visible = false; o.userData.k = 0; return o; };
  const TOP = 0.74, BOT = -0.72;
  const L = {
    breach: hud('BREACH!', TOP, 0.08, { color: '#ffd2c8' }),
    lists: hud('THE LISTS', TOP, 0.08),
    blind: hud('BLIND SPOT', TOP, 0.075, { color: '#ffd2c8' }),
    flank: hud('FIRE ALONG THE WALL', TOP, 0.065),
    km: hud('3 KM OF WALLS', TOP, 0.08), tw: hud('50+ TOWERS', BOT, 0.08),
    hoard: hud('HOARDINGS', TOP, 0.08),
    narrow: hud('NARROW OUTSIDE', TOP, 0.07), wide: hud('WIDE INSIDE', TOP, 0.07),
    port: hud('DOUBLE PORTCULLIS', TOP, 0.07),
    last: hud('LAST LINE', TOP, 0.08),
    demo: hud('TEAR IT DOWN?', TOP, 0.075, { color: '#ffd2c8' }),
    y1853: hud('REBUILT FROM 1853', TOP, 0.07),
    slate: hud('NORTHERN SLATE', TOP, 0.075),
    tileQ: hud('LOCAL TILE?', TOP, 0.075), slateQ: hud('OR SLATE?', TOP, 0.075),
    title: hud('CITÉ DE CARCASSONNE', TOP, 0.075), sub: hud('France · restored from 1853', TOP - 0.17, 0.05),
  };
  const bubAgain = kit.bubble(scene, 'Again!', [0, 0, 0], 1.3); bubAgain.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.15); bubNext.visible = false;
  const show = (o, t, a, b) => { const v = t >= a && t < b; o.visible = v; o.userData.k = v ? prog(t, a, 0.4, ease.back) : 0; if (!v) o.visible = false; };

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const towerPose = (T, k) => { T.g.position.copy(T.inP).lerp(T.outP, ease.out(k)); T.g.position.y = Y0 - T.h * (1 - ease.out(k)) * 0.9; T.g.visible = k > 0.001; };
  // tower slide-out order: nearest to the guard spot first
  const gp0 = onE(OA, OB, thGd, 0, Y0);
  towers.map((T, i) => [i, T.outP.distanceTo(gp0)]).sort((a, b) => a[1] - b[1]).forEach(([i], r) => (towers[i].order = r));
  // slate pop order: by angle around the town as seen from the S14 orbit start
  const slateOrder = towers.map((T, i) => [i, ((Math.atan2(T.outP.z, T.outP.x) - 0.6) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI)]).sort((a, b) => a[1] - b[1]);
  slateOrder.forEach(([i], r) => (towers[i].sOrder = r));
  const crumbleK = t => prog(t, T0(12) + 0.3, 2.6, ease.inOut) * (1 - prog(t, T0(13) + 0.4, 3.0, ease.inOut));

  // clouds drifting overhead (low-poly puffs)
  const clouds = [], rC = rng(91), cMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true });
  for (let n = 0; n < 16; n++) {
    const g = new THREE.Group(); scene.add(g);
    for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(14 + rC() * 10, 0), cMat); m.position.set(k * 16 - 24, rC() * 6, (rC() - 0.5) * 14); m.scale.y = 0.55; g.add(m); }
    clouds.push({ g, x0: -900 + rC() * 1800, z: -700 + rC() * 1400, y: 150 + rC() * 90 });
  }
  on(t => {
    clouds.forEach(c => c.g.position.set(-900 + ((c.x0 + 900 + t * 7) % 1800 + 1800) % 1800, c.y, c.z));
    flags.forEach((f, k) => { f.rotation.y = Math.sin(t * 5 + k * 0.7) * 0.5; f.scale.x = 0.85 + 0.15 * Math.sin(t * 7 + k); });
  });

  // ---------------- timeline ----------------
  on(t => {
    sun.target.position.set(0, 0, 0);
    setGolden(prog(t, T0(17) - 0.2, 1.6));

    // S1 outer wall rises, S3 inner wall rises
    const rO = t < T0(1) ? 0 : prog(t, T0(1) + 0.15, 1.9, ease.out), rI = t < T0(3) ? 0 : prog(t, T0(3) + 0.15, 1.9, ease.out);
    OUT.grp.visible = rO > 0.001; OUT.grp.scale.y = Math.max(0.001, rO);
    INN.grp.visible = rI > 0.001; INN.grp.scale.y = Math.max(0.001, rI);

    // S2 breach: segments topple inward, stay down until S5
    const fallK = t >= tHit && t < T0(5) ? prog(t, tHit, 0.7, ease.in) : 0;
    breach.forEach((s, n) => { s.piv.rotation.x = -s.s * fallK * (1.35 + n * 0.15); s.piv.position.y = -fallK * 2.5; s.hidden = fallK > 0.98 && t > tHit + 1.2; s.piv.visible = !s.hidden; });
    // decay / restoration of the walls
    const ck = crumbleK(t);
    [OUT, INN].forEach(R => R.segs.forEach(s => { s.mesh.scale.y = 1 - 0.28 * s.decay * ck; s.mesh.position.y = R.H * s.mesh.scale.y / 2; }));
    stoneMat.color.copy(white).lerp(decayCol, ck); towerMat.color.copy(white).lerp(decayCol, ck); merlonMat.color.copy(merlCol).lerp(decayCol, ck * 0.8);
    setMerlons(OUT, ck); setMerlons(INN, ck);

    // ram + attackers (S2-S4)
    const rp = onE(OA, OB, thB, lerp(26, OT / 2 + 4.6, prog(t, T0(2), tHit - T0(2), ease.in)) + (t > tHit ? 0.8 * Math.sin(clamp((t - tHit) / 0.4) * Math.PI) : 0), Y0);
    ram.position.copy(rp); ram.visible = t >= T0(2) - 0.05 && t < T0(5);
    ramPushers.forEach((p, k) => (p.position.y = Math.abs(Math.sin(t * 9 + k)) * 0.15));
    attackers.forEach((a, k) => {
      const vis = t >= T0(2) && t < T0(5); a.p.visible = vis; if (!vis) return;
      let pos;
      if (t < tHit + 0.3 + a.delay) pos = onE(OA, OB, thB + a.lat * 0.004, OT / 2 + 4.6 + a.back + lerp(20, 0, prog(t, T0(2), tHit - T0(2), ease.in)), Y0);
      else {
        const k1 = prog(t, tHit + 0.3 + a.delay, 1.6, ease.inOut), k2 = prog(t, tHit + 2.0 + a.delay, 3.0, ease.inOut);
        const through = onE(OA, OB, thB + a.lat * 0.003, lerp(OT / 2 + 4.6 + a.back, -6 - (k % 3) * 2.5, k1), Y0);
        const spread = onE((OA + IA) / 2 + 2, (OB + IB) / 2 + 1, lerp(thB, a.th, k2), (k % 3 - 1) * 4, Y0);
        pos = k2 > 0 ? through.lerp(spread, k2) : through;
      }
      a.p.position.copy(pos); a.p.position.y = Y0 + Math.abs(Math.sin(t * 8 + a.ph)) * 0.2; a.p.rotation.z = Math.sin(t * 6 + a.ph) * 0.08;
    });
    archers.forEach((a, k) => { a.p.visible = t >= T0(3) + 1.2 && t < T0(5); a.p.position.copy(a.pos); a.p.position.y = (Y0 + IH * rI) + 0.02; a.p.rotation.z = Math.sin(t * 3 + k) * 0.12; });
    arrows.forEach((r, k) => {
      const vis = t >= T0(4) && t < T0(5); r.a.visible = vis; if (!vis) return;
      const u = ((t - T0(4)) * 1.1 + r.ph) % 1;
      const from = onE(IA, IB, r.th, 1, Y0 + IH + 1.6), to = onE((OA + IA) / 2, (OB + IB) / 2, r.th + 0.03, (k % 3 - 1) * 4, Y0 + 0.3);
      r.a.position.copy(from).lerp(to, u); r.a.lookAt(to); r.a.rotateX(Math.PI / 2);
    });
    show(L.breach, t, tHit + 0.1, T0(3));
    show(L.lists, t, T0(4) + 0.4, T0(5));

    // S5 guard leans out, blind zone, huggers
    const s5 = t >= T0(5) && t < T0(7);
    const gpos = onE(OA, OB, thGd, OT / 2 - 0.5, Y0 + OH);
    guard.visible = s5; guard.position.copy(gpos);
    const nGd = nrmE(OA, OB, thGd); guard.rotation.set(0, 0, 0); guard.rotateOnWorldAxis(V3(-nGd[1], 0, nGd[0]), 0.45 + 0.15 * Math.sin(t * 2.5));
    const deadOn = s5 ? 1 - prog(t, T0(6) + 1.6, 0.6) : 0;
    deadZone.visible = deadOn > 0.01; deadMat.opacity = 0.75 * deadOn; deadMat.emissiveIntensity = 0.6 + 0.4 * Math.sin(t * 8);
    huggers.forEach((h, k) => { h.p.visible = s5 && t < T0(6) + 2.4; h.p.position.copy(h.base); h.p.position.x += Math.sin(t * 1.7 + h.ph) * 0.4; const back = prog(t, T0(6) + 1.6, 0.8); h.p.position.addScaledVector(V3(nGd[0], 0, nGd[1]), back * 8); });
    show(L.blind, t, T0(5) + 0.9, T0(6));
    show(L.flank, t, T0(6) + 1.3, T0(7));

    // towers: rise + slide out (S6); hoardings (S8); tile roofs fall in decay (S12); slate pops (S14)
    towers.forEach(T => {
      const k = t < T0(6) ? 0 : prog(t, T0(6) + 0.2 + Math.min(T.order, 20) * 0.08 + Math.max(0, T.order - 20) * 0.02, 0.9);
      towerPose(T, k);
      const hk = t < T0(8) ? 0 : prog(t, T0(8) + 0.25 + (T === HERO_O ? 0 : 0.5 + (T.order % 20) * 0.06), 0.5, ease.back);
      const hGone = t >= T0(12) + 0.6 + (T.order % 9) * 0.12;
      T.hoard.visible = hk > 0.01 && !hGone; T.hoard.scale.set(1, Math.max(0.01, hk), 1);
      const fallT = T0(12) + 0.5 + (T.order % 11) * 0.15, fk = clamp((t - fallT) / 0.8);
      T.tile.visible = t < fallT + 0.8; T.tile.position.y = T.h + 1.2 - fk * fk * (T.h + 2); T.tile.rotation.z = fk * 1.2;
      let slateK = t < T0(14) ? 0 : prog(t, T0(14) + 0.3 + T.sOrder * 0.045, 0.45, ease.back);
      if (T === HERO_I && t >= T0(15) && t < T0(16)) {             // S15: tile vs slate swap on the hero tower
        const ph = Math.floor((t - T0(15) - 0.2) / 1.0); const slatePh = ph % 2 === 1 || t < T0(15) + 0.2;
        const kk = prog(t, T0(15) + 0.2 + Math.max(0, ph) * 1.0, 0.35, ease.back);
        slateK = slatePh ? kk : 0;
        if (!slatePh) { T.tile.visible = true; T.tile.position.y = T.h + 1.2; T.tile.rotation.z = 0; T.tile.scale.setScalar(Math.max(0.01, kk)); }
      } else T.tile.scale.setScalar(1);
      T.slate.visible = slateK > 0.01; T.slate.scale.setScalar(Math.max(0.01, slateK));
    });
    sights.forEach((s, k) => kit.growRod(s, t >= T0(6) && t < T0(7) ? prog(t, T0(6) + 1.0 + (k % 2) * 0.15, 0.6, ease.out) : 0));
    sightMat.emissiveIntensity = 1.0 + 0.6 * Math.sin(t * 10);
    show(L.km, t, T0(7) + 1.9, T0(8)); show(L.tw, t, T0(7) + 2.9, T0(8));

    // S8 rocks drop from the hero tower's hoarding; attackers below scatter
    const s8 = t >= T0(8) && t < T0(9);
    const hc = HERO_O.outP, hn = nrmE(OA, OB, HERO_O.th), hdir = V3(hn[0], 0, hn[1]);
    rocks.forEach((r, k) => {
      const u = ((t - T0(8) - 1.0) * 0.9 + r.ph) % 1; r.r.visible = s8 && t > T0(8) + 1.0;
      const a = r.a + HERO_O.th * 0 - 0.9 + (k % 5) * 0.45, base = hc.clone().addScaledVector(hdir, 0);
      const px = base.x + Math.sin(Math.atan2(hn[0], hn[1]) + (k % 5 - 2) * 0.35) * (HERO_O.rad + 1.2), pz = base.z + Math.cos(Math.atan2(hn[0], hn[1]) + (k % 5 - 2) * 0.35) * (HERO_O.rad + 1.2);
      r.r.position.set(px, Y0 + HERO_O.h - 0.8 - u * u * (HERO_O.h - 0.4), pz); r.r.rotation.set(u * 6, u * 4, 0);
    });
    hoardMen.forEach((m, k) => { m.visible = s8; const a = Math.atan2(hn[0], hn[1]) + (k - 1) * 0.5; m.position.set(hc.x + Math.sin(a) * (HERO_O.rad + 0.9), Y0 + HERO_O.h - 1.0, hc.z + Math.cos(a) * (HERO_O.rad + 0.9)); m.rotation.z = Math.sin(t * 5 + k) * 0.2; });
    runners.forEach((r, k) => { r.p.visible = s8; const u = clamp((t - T0(8) - 1.3 - k * 0.12) / 2.2); const a = Math.atan2(hn[0], hn[1]) + (k - 2.5) * 0.25; const d = HERO_O.rad + 2 + ease.out(u) * 16; r.p.position.set(hc.x + Math.sin(a) * d, Y0 + Math.abs(Math.sin(t * 10 + k)) * 0.2, hc.z + Math.cos(a) * d); });
    show(L.hoard, t, T0(8) + 0.9, T0(9));

    // S9 arrow-slit studio
    const s9 = t >= T0(9) && t < T0(10); studio.visible = s9;
    outArrows.forEach((a, k) => { const u = ((t - T0(9)) * 0.8 + k / 3) % 1; a.position.set(0, 2.9, lerp(-tt - 0.4, 22, u)); a.visible = s9; });
    inArrows.forEach(r => { const u = ((t - T0(9)) * 0.9 + r.ph) % 1; const hitZ = tt + 0.4; const z = u < 0.6 ? lerp(18, hitZ, u / 0.6) : hitZ + (u - 0.6) * 2; const y = u < 0.6 ? 3.4 : 3.4 - (u - 0.6) * 7; r.a.position.set(r.x, Math.max(0.8, y), z); r.a.rotation.set(Math.PI / 2 + (u > 0.6 ? (u - 0.6) * 5 : 0), 0, 0); r.a.visible = s9; });
    enemies.forEach((e, k) => (e.position.y = 0.5 + Math.abs(Math.sin(t * 6 + k)) * 0.12));
    archer.rotation.z = Math.sin(t * 2) * 0.05;
    show(L.narrow, t, T0(9) + 0.7, T0(9) + 2.3); show(L.wide, t, T0(9) + 2.4, T0(10));

    // S10 gate: walkers + cart enter, two portcullises slam down
    const p1 = T0(10) + 1.7, p2 = T0(10) + 2.7;
    pc1.position.y = lerp(5.2, 0, prog(t, p1, 0.35, ease.in)); pc2.position.y = lerp(5.2, 0, prog(t, p2, 0.35, ease.in));
    const s10 = t >= T0(10) - 0.05 && t < T0(11);
    gateWalk.forEach((w, k) => { w.p.visible = s10; let x = 172 - ((t - T0(10)) * 4.5 + w.x0) % 46; if (t > p1 - 0.3) x = Math.max(x, 136 + (k % 4) * 1.6); const y = x > 150 ? Y0 * (300 - x) / 150 : Y0; w.p.position.set(x, Math.min(Y0, y) + Math.abs(Math.sin(t * 8 + k)) * 0.12, w.z); });
    { const x = Math.max(137, 178 - (t - T0(10)) * 6); gateCart.position.set(x, Y0, -2.4); gateCart.rotation.y = Math.PI; gateCart.visible = s10; gateCart.userData.legs.forEach((l, k) => (l.rotation.z = Math.sin(t * 9 + k * 1.6) * 0.35 * (x > 137.1))); }
    show(L.port, t, p1 + 0.1, T0(11));

    // S11 castle rises
    const ckk = t < T0(11) ? 0 : prog(t, T0(11) + 0.15, 1.5, ease.out);
    castle.visible = ckk > 0.001; castle.scale.set(1, Math.max(0.001, ckk), 1);
    moat.visible = t > T0(11) + 1.2; moat.scale.set(1, 1 / Math.max(0.001, ckk), 1);
    show(L.last, t, T0(11) + 1.6, T0(12));

    // S12 decay: debris falls; S13 restoration: scaffolds, workers, stones fly back up
    debris.forEach((d, k) => { const vis = t >= T0(12) + 0.4 && t < T0(13); d.r.visible = vis; if (!vis) return; const u = ((t - T0(12) - 0.4) * 0.55 + d.ph / 2.5) % 1; const p = onE(IA, IB, d.th, -IT / 2 - 0.8 - u * 3 + d.off, Y0 + IH - u * u * (IH - (TY - Y0))); d.r.position.copy(p); d.r.rotation.set(u * 5, u * 3, 0); });
    wreckCarts.forEach((c, k) => { c.visible = t >= T0(12) && t < T0(14); const p = onE(IA, IB, HERO_I.th + 0.12 - (t - T0(12)) * 0.012 + k * 0.08, -IT / 2 - 5 - k * 3, TY); c.position.copy(p); c.rotation.y = Math.atan2(-tanE(IA, IB, HERO_I.th).z, -tanE(IA, IB, HERO_I.th).x); c.userData.legs.forEach((l, j) => (l.rotation.z = Math.sin(t * 9 + j * 1.6) * 0.35)); });
    show(L.demo, t, T0(12) + 1.2, T0(13));
    scaff.visible = t >= T0(13) && t < T0(14); scaff.scale.y = Math.max(0.01, prog(t, T0(13), 0.6, ease.out));
    workers.forEach((w, k) => { w.p.visible = scaff.visible; const p = onE(IA, IB, w.th + Math.sin(t * 0.8 + k) * 0.01, -IT / 2 - 1.2, TY + w.lev * 3.5 + 0.05); w.p.position.copy(p); w.p.rotation.z = Math.sin(t * 4 + k) * 0.15; });
    flyStones.forEach((f, k) => { const vis = t >= T0(13) + 0.4 && t < T0(14); f.r.visible = vis; if (!vis) return; const u = ((t - T0(13) - 0.4) * 0.6 + f.ph) % 1; const a = onE(IA, IB, f.th, -IT / 2 - 6, TY), b = onE(IA, IB, f.th, 0, Y0 + IH + 0.6); f.r.position.copy(a).lerp(b, ease.inOut(u)); f.r.position.y += Math.sin(u * Math.PI) * 6; f.r.rotation.set(0, u * 3, 0); });
    show(L.y1853, t, T0(13) + 1.4, T0(14));
    show(L.slate, t, T0(14) + 1.0, T0(15));
    { const ph = Math.floor((t - T0(15) - 0.2) / 1.0); const inS = t >= T0(15) + 0.2 && t < T0(16); show(L.tileQ, t, inS && ph % 2 === 0 ? T0(15) + 0.2 + ph : 1e9, 1e9); if (!(inS && ph % 2 === 0)) L.tileQ.visible = false; show(L.slateQ, t, inS && ph % 2 === 1 ? T0(15) + 0.2 + ph : 1e9, 1e9); if (!(inS && ph % 2 === 1)) L.slateQ.visible = false; }

    // Gus: S16 lands on the slate apex, slides down, hops onto the wall walk; stays for S17-S18
    let gOn = false;
    const faceCam = (dirV, extra = 0) => Math.atan2(-dirV.z, dirV.x) + extra;
    if (t >= SL0 - 0.9 && t < SL1) {
      gOn = true; const k = prog(t, SL0 - 0.9, 0.9, ease.out);
      gus.position.copy(apex).add(V3(lerp(-14, 0, k), lerp(9, 0, k) + 0.05, lerp(6, 0, k)));
      gus.rotation.set(0, faceCam(inG, -0.9), 0); gus.userData.flap(t, k < 0.97);
      if (t > SL0) { gus.position.copy(apex).add(V3(0, 0.05 + Math.abs(Math.sin((t - SL0) * 9)) * 0.1, 0)); gus.userData.flap(t, false); }
    } else if (t >= SL1 && t < SL2) {
      gOn = true; const k = prog(t, SL1, SL2 - SL1, ease.in);
      gus.position.copy(apex).lerp(eave, k); gus.position.y += 0.1;
      const slope = Math.atan2(HERO_I.sH, HERO_I.rad + 0.8);
      gus.rotation.set(0, faceCam(inG, 0), 0); gus.rotateZ(-slope * 0.9); gus.userData.flap(t, false);
    } else if (t >= SL2 && t < SL3) {
      gOn = true; const k = prog(t, SL2, SL3 - SL2, ease.linear);
      gus.position.copy(eave).lerp(GUS_SPOT, k); gus.position.y += Math.sin(k * Math.PI) * 2.2;
      gus.rotation.set(0, faceCam(inG, 0), 0); gus.rotateZ(-0.6 * (1 - k)); gus.userData.flap(t, true);
    } else if (t >= SL3) {
      gOn = true; gus.position.copy(GUS_SPOT); gus.position.y += t < SL3 + 0.3 ? Math.abs(Math.sin((t - SL3) * 10)) * 0.12 : 0;
      gus.rotation.set(0, faceCam(inG, 1.15) + Math.sin(t * 1.6) * 0.06, 0); gus.userData.flap(t, false);
    }
    gus.visible = gOn;
    gus.updateMatrixWorld(true); const head = gus.localToWorld(V3(0.7, 1.25, 0));
    bubAgain.visible = t >= SL3 + 0.15 && t < T0(17); if (bubAgain.visible) { bubAgain.position.copy(head).add(V3(0, 0.6, 0)); pop(bubAgain, t, SL3 + 0.15); }
    show(L.title, t, T0(17) + 0.6, T0(18)); show(L.sub, t, T0(17) + 1.1, T0(18));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const A = (a, b, th, off, y) => onE(a, b, th, off, y).toArray();
  // S0 hook: fast low fly over the vineyards toward the hill
  dir.follow(0, (t, u) => {
    const pos = V3(40, 2.3, 640).lerp(V3(14, 6.5, 236), u);
    const look = V3(34, -16, 590).lerp(V3(0, 34, 0), Math.pow(u, 1.6));
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S1 single wall rises (orbit)
  dir.add({ t0: T0(1), orbit: { center: [0, Y0, 0], radius: 170, radius2: 135, height: 46, height2: 32, a0: 0.95, a1: 0.25, lookY: 6 }, push: 0, drift: 0 });
  // S2 ram breaches the wall
  { const c1 = A(OA, OB, thB + 0.3, 30, Y0 + 12), c2 = A(OA, OB, thB + 0.16, 20, Y0 + 7), lk = A(OA, OB, thB, 0, Y0 + 3.5);
    dir.add({ t0: T0(2), from: { pos: c1, look: lk }, to: { pos: c2, look: lk }, push: 0.05, drift: 0.12 }); }
  // S3 inner wall rises behind (wide, high)
  dir.follow(T0(3), (t, u) => { const th = lerp(thB + 0.55, thB - 0.1, ease.inOut(u)); return { pos: A(OA, OB, th, 22, Y0 + lerp(26, 20, u)), look: A(IA, IB, th - 0.12, 0, Y0 + 10) }; });
  // S4 fly along the lists
  dir.follow(T0(4), (t, u) => { const th = lerp(thB - 0.05, thB + 0.75, u), p = onE((OA + IA) / 2 + 1, (OB + IB) / 2 + 1, th, 0, Y0 + 7 - 2 * u), lk = onE((OA + IA) / 2, (OB + IB) / 2, th + 0.16, -3, Y0 + 4); return { pos: p.toArray(), look: lk.toArray() }; });
  // S5-S6 outside the wall at the guard spot; towers slide out either side
  dir.follow(T0(5), (t, u) => {
    const k = ease.inOut(u), th = lerp(thGd - 0.26, thGd + 0.06, k);
    const p = onE(OA, OB, th, lerp(9, 26, k), Y0 + lerp(3.5, 15, k)), lk = onE(OA, OB, lerp(thGd - 0.05, thGd - 0.01, k), 0, Y0 + lerp(4.5, 6, k));
    return { pos: p.toArray(), look: lk.toArray() };
  });
  // S7 high orbit: 3 km, 50+ towers
  dir.add({ t0: T0(7), orbit: { center: [0, Y0, 0], radius: 210, radius2: 150, height: 150, height2: 125, a0: 1.0, a1: 0.2, lookY: 0 }, push: 0, drift: 0 });
  // S8 hoardings on the hero outer tower
  { const hc = HERO_O.outP, hn = nrmE(OA, OB, HERO_O.th);
    dir.follow(T0(8), (t, u) => { const a = Math.atan2(hn[0], hn[1]) + lerp(0.75, 0.15, ease.inOut(u)), d = lerp(30, 20, u); return { pos: [hc.x + Math.sin(a) * d, Y0 + lerp(18, 11, u), hc.z + Math.cos(a) * d], look: [hc.x, Y0 + lerp(9, 8, u), hc.z] }; }); }
  // S9 arrow slit: from outside the slit, then swing up over it to see the splay
  dir.follow(T0(9), (t, u) => {
    const k = ease.inOut(clamp(u * 1.15));
    const k2 = ease.inOut(clamp((u - 0.3) / 0.6));
    const pos = [SX + lerp(lerp(7, 2.2, clamp(u / 0.3)), 0, k2), lerp(3.2, 16, k2), SZ + lerp(lerp(13, 6.5, clamp(u / 0.3)), 4.5, k2)], look = [SX, lerp(3.0, 0, k2), SZ + lerp(tt, -0.3, k2)];
    return { pos, look };
  });
  // S10 gate: low approach on the road
  dir.add({ t0: T0(10), from: { pos: [180, Y0 + 3.5, 16], look: [133, Y0 + 7, 0] }, to: { pos: [150, Y0 + 3.0, 6], look: [128, Y0 + 5.5, 0] }, push: 0, drift: 0.12 });
  // S11 castle within the city
  dir.add({ t0: T0(11), from: { pos: [CASTLE.x + 62, TY + 30, CASTLE.z + 52], look: [CASTLE.x, TY + 8, CASTLE.z] }, to: { pos: [CASTLE.x + 30, TY + 17, CASTLE.z + 30], look: [CASTLE.x, TY + 9, CASTLE.z] }, push: 0, drift: 0.55 });
  // S12-S13 decay and restoration at the north wall (camera inside the town)
  { const c = HERO_I.outP;
    dir.follow(T0(12), (t, u) => { const k = ease.inOut(u), p = c.clone().addScaledVector(inG, lerp(42, 30, k)).add(tanE(IA, IB, HERO_I.th).multiplyScalar(lerp(22, -10, k))).setY(Y0 + lerp(30, 22, k)); const lk = c.clone().addScaledVector(inG, 6).setY(Y0 + 11); return { pos: p.toArray(), look: lk.toArray() }; }); }
  // S14 slate roofs pop on every tower (orbit)
  dir.add({ t0: T0(14), orbit: { center: [0, Y0, 0], radius: 170, radius2: 125, height: 58, height2: 44, a0: 0.55, a1: -0.25, lookY: 10 }, push: 0, drift: 0 });
  // S15-S16 hero tower: tile vs slate, then Gus's slide
  { const c = HERO_I.outP, tg = tanE(IA, IB, HERO_I.th);
    dir.follow(T0(15), (t, u) => {
      const k = ease.inOut(u);
      const p = c.clone().addScaledVector(inG, lerp(20, 14, k)).addScaledVector(tg, lerp(-16, 7, k)).setY(Y0 + HERO_I.h + lerp(7, 3, k));
      const gt = t >= SL0 - 0.9 ? gus.position.clone().add(V3(0, 1, 0)) : c.clone().setY(Y0 + HERO_I.h + 3);
      const lk = c.clone().setY(Y0 + HERO_I.h + 3).lerp(gt, clamp((t - SL0 + 0.9) / 1.5) * 0.6);
      return { pos: p.toArray(), look: lk.toArray() };
    }); }
  // S17 golden-hour reveal: wide orbit
  dir.add({ t0: T0(17), orbit: { center: [0, Y0, 0], radius: 250, radius2: 175, height: 105, height2: 70, a0: 1.25, a1: 0.6, lookY: 14 }, push: 0, drift: 0 });
  // S18 move in toward Gus on the wall walk (Gus low in frame, below the caption band)
  const PITCH = Math.atan(0.44 * Math.tan(25 * Math.PI / 180));
  dir.follow(T0(18), (t, u) => {
    const k = ease.inOut(u), gc = GUS_SPOT.clone().add(V3(0, 0.75 * GS, 0));
    const yaw = lerp(0.62, 0.02, k), d = lerp(14, 11.5, k), h = lerp(2.4, 1.5, k);
    const dv = inG.clone().applyAxisAngle(V3(0, 1, 0), yaw);
    const C = gc.clone().addScaledVector(dv, d).add(V3(0, h, 0));
    const to = gc.clone().sub(C), hor = Math.hypot(to.x, to.z), pitch = Math.atan2(to.y, hor) + PITCH;
    const look = C.clone().add(V3(to.x / hor * Math.cos(pitch), Math.sin(pitch), to.z / hor * Math.cos(pitch)).multiplyScalar(10));
    return { pos: C.toArray(), look: look.toArray() };
  });

  // HUD placement + caption-band guard for bubbles (after the camera is set)
  const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const applyBase = dir.apply.bind(dir);
  dir.apply = t => {
    const i = applyBase(t);
    camera.updateMatrixWorld(); camera.getWorldDirection(_f);
    _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1);
    for (const { o, fy, frac } of HUD) {
      if (!o.visible) continue;
      const d = 6, hh = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      o.position.copy(camera.position).addScaledVector(_f, d).addScaledVector(_u, fy * hh);
      const bs = o.userData.baseScale, want = frac * 2 * hh * Math.max(0.001, o.userData.k);
      o.scale.set(want * bs.x / bs.y, want, 1);
    }
    // "Next?" bubble beside Gus's head in the last shot
    bubNext.visible = t >= T0(18) + 0.6;
    if (bubNext.visible) {
      gus.updateMatrixWorld(true); const head = gus.localToWorld(V3(0.7, 1.2, 0));
      bubNext.position.copy(head).addScaledVector(_r, 1.0).addScaledVector(_u, -0.35);
      pop(bubNext, t, T0(18) + 0.6);
    }
    [bubAgain, bubNext].forEach(b => { if (b.visible) bandGuard(camera, b); });
    return i;
  };

  // punch-zooms on punchlines and numbers
  const W = words || [];
  const at = (re, a) => (W.find(w => w.s >= a - 0.05 && re.test(w.w)) || {}).s;
  dir.punch([tHit, T0(3) + 0.3, at(/^three$/i, T0(7)), at(/^50/, T0(7)), T0(10) + 1.7, T0(11) + 1.6, T0(12) + 0.6, at(/^1853/, T0(13)), T0(14) + 1.0, SL3, T0(17) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [tHit + 0.1, T0(4) + 0.4, T0(5) + 0.9, T0(6) + 1.3, T0(7) + 1.9, T0(7) + 2.9, T0(8) + 0.9, T0(9) + 0.7, T0(9) + 2.4, T0(11) + 1.6, T0(12) + 1.2, T0(13) + 1.4, T0(14) + 1.0, SL3 + 0.15, T0(17) + 0.6, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tHit, type: 'thud' }, { t: p1Time(), type: 'thud' }, { t: p1Time() + 1.0, type: 'thud' }, { t: T0(6) + 1.0, type: 'ding' }, { t: SL3, type: 'ding' });
  function p1Time() { return T0(10) + 1.7 + 0.35; }

  // framing checks
  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`carcassonne: ${NT} towers, ${houses.length} houses, ${vineData.length} vines, end ${END.toFixed(1)} s`);
  return { director: dir, update: t => { dir.apply(t); updaters.forEach(f => f(t)); }, sfx };
}
