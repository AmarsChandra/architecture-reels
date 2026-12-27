// 20 Fenchurch Street, "the Walkie-Talkie" — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { NF, NC, FH, HB, CROWN, W, D0, D1, floorP, ring, southZ, prismGeo, mullionTex, withFollow, path, bus, walkieTalkie } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wd = words || [];
  const at = (re, after = 0) => (Wd.find(w => w.s >= after && re.test(w.w)) || {}).s;

  // ---------------- world: City of London street grid ----------------
  kit.plane(scene, [3000, 3000], P.ground, [0, -0.05, 0]);
  kit.water(scene, [3000, 300], [0, -0.3, 560]);                         // the Thames to the south
  const roadMat = kit.mat(0x5d6168, { unique: true });
  const RX = [-330, -190, -58, 58, 190, 330];                           // roads running north-south (x = const)
  const RZ = [-330, -190, -58, 78, 210, 330];                           // roads running east-west (z = const); 78 = Eastcheap
  const RW = 14;
  const roadPlane = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roadMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.03, z); m.receiveShadow = true; scene.add(m); };
  RX.forEach(x => roadPlane(RW, 1400, x, 0)); RZ.forEach(z => roadPlane(1400, RW, 0, z));
  for (let k = -680; k < 680; k += 14) {
    RX.forEach(x => kit.box(scene, [0.4, 0.05, 4], 0xf1ede4, [x, 0.04, k]));
    RZ.forEach(z => kit.box(scene, [4, 0.05, 0.4], 0xf1ede4, [k, 0.04, z]));
  }
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(102, 122), kit.mat(0xeee6d6, { unique: true })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.06, 10); plaza.receiveShadow = true; scene.add(plaza);

  // filler blocks (low City streets), skipping our block and the cluster block
  const cityG = new THREE.Group(); scene.add(cityG);
  const ex = [-560, ...RX, 560], ez = [-560, ...RZ, 560];
  let seed = 40;
  for (let a = 0; a < ex.length - 1; a++) for (let b = 0; b < ez.length - 1; b++) {
    const x0 = ex[a] + RW / 2 + 3, x1 = ex[a + 1] - RW / 2 - 3, z0 = ez[b] + RW / 2 + 3, z1 = ez[b + 1] - RW / 2 - 3;
    if (x0 < 0 && x1 > 0 && z0 < 0 && z1 > 0) continue;                // our site
    if (z1 > 450) continue;                                             // river
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if (cx > -60 && cx < 260 && cz < -150 && cz > -400) continue;       // the tower cluster
    const far = Math.max(Math.abs(cx), Math.abs(cz));
    cityG.add(kit.city(scene, [x0, z0, x1 - 20, z1 - 20], { seed: seed++, minH: 12, maxH: far > 250 ? 55 : 38, cell: 20, fill: 0.88 }));
  }
  // the eastern cluster: generic tall towers + a pickle and a wedge (for context, unnamed)
  const cluster = new THREE.Group(); scene.add(cluster);
  for (const [x, z, w, h, c] of [[40, -250, 34, 230, 0xaab4be], [120, -230, 30, 200, 0x9fb0c0], [170, -300, 36, 260, 0xb4bcc6], [80, -330, 28, 170, 0xc3c9d0], [-20, -300, 26, 150, 0xa3aeb9], [210, -220, 24, 140, 0xb9c2cb]]) kit.box(cluster, [w, h, w], c, [x, 0, z]);
  const pick = new THREE.Mesh(new THREE.CapsuleGeometry(14, 120, 6, 16), kit.mat(0x6f8fa8, { roughness: 0.4 })); pick.position.set(-10, 74, -210); pick.castShadow = true; cluster.add(pick);
  const wedge = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 24, 225, 4, 1), kit.mat(0xd0d6dc)); wedge.position.set(120, 112.5, -160); wedge.rotation.y = Math.PI / 4; wedge.castShadow = true; cluster.add(wedge);
  const ringM = new THREE.Mesh(new THREE.TorusGeometry(170, 3, 6, 64), kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.5, transparent: true, opacity: 0.85 }));
  ringM.rotation.x = Math.PI / 2; ringM.position.set(95, 2, -265); scene.add(ringM); ringM.visible = false;
  const lblCluster = kit.label(scene, 'TOWER CLUSTER', [95, 215, -265], 42); lblCluster.visible = false;

  // trees on the plaza, hoarding + crane for the empty site
  const rT = rng(9);
  for (let i = 0; i < 10; i++) kit.tree(scene, [-44 + rT() * 88, 0, 50 + rT() * 14], 0.9 + rT() * 0.4);
  const hoard = new THREE.Group(); scene.add(hoard);
  for (const [w, d, x, z] of [[70, 0.4, 0, 30], [70, 0.4, 0, -30], [0.4, 60, 35, 0], [0.4, 60, -35, 0]]) kit.box(hoard, [Math.max(w, 0.4), 3, Math.max(d, 0.4)], 0x2f5d8a, [x, 0, z]);
  const siteCrane = kit.crane(scene, [-24, -18], 90, 50); siteCrane.top.rotation.y = 0.6;

  // traffic: red buses + black cabs on every road
  const vehicles = [], rV = rng(4);
  for (const [axis, list] of [['x', RZ], ['z', RX]]) for (const c of list) for (const sgn of [1, -1]) {
    const n = c === 78 ? 8 : 4;
    for (let k = 0; k < n; k++) {
      const isBus = rV() < 0.45;
      const v = isBus ? bus(kit, scene) : kit.car(scene, [0, 0, 0], rV() < 0.7 ? 0x1f1f22 : P.cars[k % P.cars.length]);
      vehicles.push({ v, axis, c: c + sgn * 3.2, sgn, speed: (isBus ? 9 : 13) + rV() * 4, off: rV() * 900 });
    }
  }
  // F = focus point of the reflected sunlight on Eastcheap; keep traffic out of the hot spot during the beat
  const F = new THREE.Vector3(10, 0, 78);
  on(t => vehicles.forEach(o => {
    let s = (((o.off + o.speed * o.sgn * t) % 900) + 900) % 900 - 450;
    if (o.axis === 'x' && o.c > 70 && o.c < 86 && t > T0(10) && t < T0(14) && Math.abs(s - F.x) < 26) s = F.x + Math.sign(s - F.x || 1) * 26 + (s - F.x) * 0.2;
    if (o.axis === 'x') { o.v.position.set(s, 0, o.c); o.v.rotation.y = o.sgn > 0 ? 0 : Math.PI; }
    else { o.v.position.set(o.c, 0, s); o.v.rotation.y = o.sgn > 0 ? -Math.PI / 2 : Math.PI / 2; }
  }));
  // pavement walkers on Eastcheap and Fenchurch Street
  const walkers = [];
  for (let k = 0; k < 70; k++) {
    const zs = [78 - 9, 78 + 9, -58 - 9, -58 + 9][k % 4];
    walkers.push({ p: kit.person(scene, [0, 0, zs]), z: zs, x0: rV() * 500 - 250, v: (rV() < 0.5 ? 1 : -1) * (1.2 + rV()) });
  }
  on(t => walkers.forEach((w, n) => { w.p.position.x = (((w.x0 + w.v * t) + 250) % 500 + 500) % 500 - 250; w.p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.08; }));

  // ---------------- the tower: a stack of floor prisms that morph together ----------------
  const geo = prismGeo(26);
  const glassTex = mullionTex();
  const glassMat = new THREE.MeshStandardMaterial({ map: glassTex, color: 0xffffff, roughness: 0.25, metalness: 0.25 });
  const tower = new THREE.Group(); scene.add(tower);
  const floors = [];
  for (let i = 0; i < NF; i++) {
    const sm = kit.mat(0xdfe3e6, { unique: true });
    const gl = new THREE.Mesh(geo, glassMat), sp = new THREE.Mesh(geo, sm);
    gl.castShadow = gl.receiveShadow = sp.castShadow = sp.receiveShadow = true;
    tower.add(gl, sp); floors.push({ i, gl, sp, sm });
  }
  let lastK = -1;
  const setForm = k => {
    if (Math.abs(k - lastK) < 1e-4) return; lastK = k;
    geo.userData.set(0.13 * k, 0.05 * k);
    floors.forEach(f => {
      const p = floorP(f.i, k);
      f.gl.scale.set(p.wx, FH * 0.74, p.depth); f.gl.position.set(0, p.y, p.zc);
      f.sp.scale.set(p.wx + 0.3, FH * 0.26, p.depth + 0.3); f.sp.position.set(0, p.y + FH * 0.74, p.zc);
    });
  };
  setForm(0);
  // Sky Garden crown: lofted glass, south edge vertical, roof sloping down to the north
  const top = floorP(NF - 1, 1);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xbfe0ef, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.55, side: THREE.DoubleSide, emissive: 0x6fb6d8, emissiveIntensity: 0.12, depthWrite: false });
  const crown = new THREE.Group(); scene.add(crown);
  {
    const R = ring(0.13, 0.05), LV = 7, pos = [];
    const ringAt = j => { const f = j / (LV - 1), depth = top.depth * (1 - 0.55 * Math.pow(f, 1.6)), zc = top.zc + (top.depth - depth) * 0.5;
      return R.map(([x, z]) => [x * top.wx * (1 - 0.06 * f), HB + f * CROWN, zc + z * depth * (z > 0 ? 1 : 1)]); };
    const rings = [...Array(LV)].map((_, j) => ringAt(j));
    for (let j = 0; j < LV - 1; j++) for (let q = 0; q < R.length; q++) {
      const a = rings[j][q], b = rings[j][(q + 1) % R.length], c = rings[j + 1][(q + 1) % R.length], d = rings[j + 1][q];
      pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
    const tp = rings[LV - 1]; const cx = tp.reduce((s, p) => s + p[0], 0) / tp.length, cz = tp.reduce((s, p) => s + p[2], 0) / tp.length;
    for (let q = 0; q < tp.length; q++) pos.push(cx, HB + CROWN, cz, ...tp[(q + 1) % tp.length], ...tp[q]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, crownMat); crown.add(m);
    // glazing bars: vertical ribs on the crown
    for (let q = 0; q < NC; q += 2) kit.rod(crown, rings[0][q], rings[LV - 1][q], 0.18, 0xe8edf0);
  }
  const CY = HB + CROWN, CZ = top.zc + top.depth * 0.25;     // crown peak (approx)
  // garden inside the crown: paving, terraces on east + west, bar, visitors
  const garden = new THREE.Group(); scene.add(garden);
  const pave = new THREE.Mesh(geo, kit.mat(0xe9e2d4)); pave.scale.set(top.wx - 0.4, 0.3, top.depth - 0.4); pave.position.set(0, HB, top.zc); garden.add(pave);
  const terraceTrees = [];
  for (const s of [-1, 1]) for (let st = 0; st < 3; st++) {
    const x = s * (top.wx / 2 - 6 - st * 5);
    kit.box(garden, [5, 1.2 + st * 1.4, top.depth * 0.6 - st * 6], 0x86c26a, [x, HB + 0.3, top.zc - 2]);
    for (let n = 0; n < 3; n++) terraceTrees.push(kit.tree(garden, [x + (n - 1) * 0.8, HB + 1.5 + st * 1.4, top.zc - 14 + n * 12 - st * 2], 0.55 + (n % 2) * 0.15));
  }
  const barTop = kit.box(garden, [12, 1.1, 2.2], 0xd9a441, [0, HB + 0.3, top.zc + 6], { emissive: 0xffb84a, emissiveIntensity: 0.4 });
  const gardenPeople = [];
  for (let n = 0; n < 22; n++) gardenPeople.push({ p: kit.person(garden, [0, HB + 0.3, 0], 1), x0: -14 + (n * 7.3) % 28, z0: top.zc - 16 + (n * 5.1) % 34, ph: n });
  const lblFree = kit.label(scene, 'FREE PUBLIC GARDEN', [0, CY + 12, top.zc], 6.5); lblFree.visible = false;
  const lbl10m = kit.label(scene, '10 MILLION VISITORS', [0, CY + 12, top.zc], 6.5); lbl10m.visible = false;
  // external glass lift on the east face
  const lift = new THREE.Group(); scene.add(lift);
  kit.box(lift, [3.2, 3.6, 4], 0xbfe0ef, [0, 0, 0], { transparent: true, opacity: 0.45 });
  for (let n = 0; n < 4; n++) kit.person(lift, [((n % 2) - 0.5) * 1.2, 0.1, (Math.floor(n / 2) - 0.5) * 1.6], 1);

  // ---------------- rent beat: £ labels and spandrel colours ----------------
  const lblLow = kit.label(scene, '£', [14, 14, 32], 7, { color: '#9fb0c0' }); lblLow.visible = false;
  const lblHigh = kit.label(scene, '£££', [10, HB - 16, 32], 9, { color: '#ffd34d' }); lblHigh.visible = false;
  const cLow = new THREE.Color(0x8a96a3), cHigh = new THREE.Color(0xffc93a), cBase = new THREE.Color(0xdfe3e6), tmpC = new THREE.Color();

  // 2x beat: dimension bars at bottom and top (east side view)
  const dimMat = kit.mat(P.accent, { unique: true, emissive: P.accent, emissiveIntensity: 0.4 });
  const pB = floorP(0, 1), pT = floorP(NF - 1, 1);
  const dimB = kit.rod(scene, [pB.wx / 2 + 3, 2, pB.zc - pB.depth / 2], [pB.wx / 2 + 3, 2, pB.zc + pB.depth / 2], 0.9, 0, { material: dimMat });
  const dimT = kit.rod(scene, [pT.wx / 2 + 3, HB + 1, pT.zc - pT.depth / 2 - 1], [pT.wx / 2 + 3, HB + 1, pT.zc + pT.depth / 2 + 1], 0.9, 0, { material: dimMat });
  dimB.visible = dimT.visible = false;
  const lbl1x = kit.label(scene, '1×', [pB.wx / 2 + 6, 14, pB.zc], 12); lbl1x.visible = false;
  const lbl2x = kit.label(scene, '2×', [pT.wx / 2 + 6, HB + 16, pT.zc], 16); lbl2x.visible = false;

  // planners at the foot of the tower
  const planners = [[-14, 46], [-10, 48], [-12, 43]].map(([x, z]) => kit.person(scene, [x, 0.06, z], 1.2));
  const plannerBub = kit.bubble(scene, 'What do we get?', [-12, 3.6, 46], 2.4); plannerBub.visible = false;

  // ---------------- sunlight: rays focused onto Eastcheap ----------------
  const rayMatIn = kit.mat(0xfff2b0, { unique: true, transparent: true, opacity: 0.45, emissive: 0xffe08a, emissiveIntensity: 0.9 });
  const rayMatOut = kit.mat(0xffd060, { unique: true, transparent: true, opacity: 0.7, emissive: 0xffb030, emissiveIntensity: 1.2 });
  const SD = new THREE.Vector3(0.25, 0.7, 0.67).normalize();
  const rays = [];
  for (const fi of [16, 22, 28, 34]) for (const u of [-0.36, -0.12, 0.12, 0.36]) {
    const p = floorP(fi, 1), x = u * p.wx, fp = new THREE.Vector3(x, p.y + FH * 0.5, southZ(fi, x) + 0.4);
    const A = fp.clone().addScaledVector(SD, 70);
    rays.push({ inn: kit.rod(scene, A.toArray(), fp.toArray(), 0.35, 0, { material: rayMatIn }), out: kit.rod(scene, fp.toArray(), [F.x + (u * 3), 0.3, F.z], 0.45, 0, { material: rayMatOut }), d: rays.length });
  }
  rays.forEach(r => { r.inn.visible = r.out.visible = false; });
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(18, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff1b8, fog: false })); sunBall.position.copy(SD.clone().multiplyScalar(520)).add(new THREE.Vector3(0, 60, 0)); scene.add(sunBall); sunBall.visible = false;
  const hot = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 0.15, 28), kit.mat(0xffa030, { unique: true, transparent: true, opacity: 0.75, emissive: 0xff7a1a, emissiveIntensity: 1.4 }));
  hot.position.set(F.x, 0.12, F.z); scene.add(hot); hot.visible = false;
  const lbl91 = kit.label(scene, '91°C', [F.x, 11, F.z], 5); lbl91.visible = false;
  // shimmer particles
  const shim = [...Array(14)].map((_, n) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 0), kit.mat(0xffe2a0, { unique: true, transparent: true, opacity: 0.7, emissive: 0xffc060 })); scene.add(m); m.visible = false; return m; });
  // the Jaguar
  const jag = kit.car(scene, [F.x + 3, 0, F.z + 3.2], 0x1d4a33, Math.PI);
  const jagMat = kit.mat(0x1d4a33, { unique: true });
  jag.children.slice(0, 2).forEach(m => (m.material = jagMat));
  const mirror = kit.box(jag, [0.3, 0.3, 0.5], 0x1d4a33, [-0.6, 1.0, 1.05], { unique: true });
  const lbl946 = kit.label(scene, '£946 BILL', [F.x + 3, 7.5, F.z + 3], 3.6, { color: '#ffd34d' }); lbl946.visible = false;
  const smoke = [...Array(10)].map(() => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), kit.mat(0x8a8a8a, { unique: true, transparent: true, opacity: 0.6 })); scene.add(m); m.visible = false; return m; });
  // onlookers with phones around the hot spot
  const onlook = [];
  for (let n = 0; n < 16; n++) { const a = n / 16 * Math.PI * 2, r = 11 + (n % 3) * 1.5; onlook.push(kit.person(scene, [F.x + Math.cos(a) * r, 0, F.z + Math.sin(a) * r], 1)); }

  // Gus
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;
  const hotBub = kit.bubble(scene, 'HOT!', [0, 0, 0], 1.8); hotBub.visible = false;

  // ---------------- sunshade fins on the south face ----------------
  const finMat = new THREE.MeshStandardMaterial({ color: 0x8d969e, roughness: 0.45, metalness: 0.5, side: THREE.DoubleSide });
  const fins = [];
  for (let i = 4; i < NF - 1; i++) for (const dy of [0.35, 0.75]) {
    const p = floorP(i, 1), y = p.y + FH * dy, zA = southZ(i, 0);
    const pos = [];
    for (let j = 0; j < 20; j++) {
      const x0 = (-0.5 + j / 20) * p.wx, x1 = (-0.5 + (j + 1) / 20) * p.wx, z0 = southZ(i, x0) - zA, z1 = southZ(i, x1) - zA;
      const q = [[x0, 0, z0 + 0.3], [x1, 0, z1 + 0.3], [x1, -0.6, z1 + 4.2], [x0, -0.6, z0 + 4.2]];
      pos.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, finMat); m.position.set(0, y, zA); m.castShadow = true; scene.add(m); m.visible = false;
    fins.push({ m, i });
  }

  // ---------------- wind ----------------
  const NWS = 90, streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(9, 0.6, 0.6), kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.85, emissive: 0xffffff, emissiveIntensity: 0.4 }), NWS);
  streaks.castShadow = false; scene.add(streaks); streaks.visible = false;
  const rW = rng(55), wind = [...Array(NWS)].map(() => ({ x: (rW() - 0.5) * 50, fi: 18 + Math.floor(rW() * 16), ph: rW(), side: rW() < 0.5 ? -1 : 1 }));
  const signs = [];
  for (let n = 0; n < 6; n++) { const g = new THREE.Group(); kit.box(g, [1.2, 1.4, 0.15], [0xe8402f, 0xf2c14e, 0x4f8fd6][n % 3], [0, 0, 0]); g.position.set(-24 + n * 9, 0, 64); scene.add(g); signs.push(g); }
  const gustPeople = [];
  for (let n = 0; n < 14; n++) gustPeople.push(kit.person(scene, [-30 + n * 4.4, 0.06, 58 + (n % 3) * 3], 1));
  const lblDown = kit.label(scene, 'DOWNDRAUGHT', [0, 22, 36], 5); lblDown.visible = false;

  // ---------------- wind tunnel lab (far west) ----------------
  const LX = -760, LZ = 0, lab = new THREE.Group(); lab.position.set(LX, 0, LZ); scene.add(lab);
  kit.box(lab, [90, 0.4, 60], 0xd9d4cb, [0, 0, 0]);
  kit.box(lab, [90, 22, 0.6], 0xb8bec4, [0, 0, -30]);
  kit.box(lab, [30, 3.0, 12], 0x7d848b, [0, 0.4, 0]);                       // table
  const model = new THREE.Group(); model.position.set(0, 3.4, 0); lab.add(model);
  for (let i = 0; i < 10; i++) { const p = floorP(i * 3.9, 1); const m = new THREE.Mesh(geo, i % 2 ? glassMat : kit.mat(0xdfe3e6)); m.scale.set(p.wx * 0.05, FH * 3.9 * 0.05, p.depth * 0.05); m.position.set(0, p.y * 0.05, p.zc * 0.05); model.add(m); }
  const rM = rng(12); for (let n = 0; n < 26; n++) { const x = -12 + rM() * 24, z = -5 + rM() * 10; if (Math.abs(x) < 2.5 && Math.abs(z) < 2.5) continue; kit.box(model, [1.2, 0.6 + rM() * 1.6, 1.2], P.building, [x, 0, z]); }
  kit.box(lab, [30, 9, 12], 0xcfe6f2, [0, 3.4, 0], { transparent: true, opacity: 0.18, unique: true });
  const fan = new THREE.Group(); fan.position.set(-17, 7.9, 0); lab.add(fan);
  kit.box(fan, [1.2, 9, 12], 0x555b61, [0, -4.5, 0]);
  const blades = new THREE.Group(); blades.position.set(1, 0, 0); fan.add(blades);
  for (let k = 0; k < 4; k++) { const b = kit.box(blades, [0.2, 3.6, 0.9], 0xd0d6dc, [0, 0, 0], { center: true }); b.rotation.x = k * Math.PI / 2; b.position.set(0, Math.cos(k * Math.PI / 2) * 1.8, Math.sin(k * Math.PI / 2) * 1.8); }
  const engineers = [[-6, 9], [5, 9], [14, -8]].map(([x, z]) => kit.person(lab, [x, 0.2, z], 1.1));
  const NL = 40, labStreaks = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 0.12, 0.12), kit.mat(0x4fc3ff, { unique: true, emissive: 0x4fc3ff, emissiveIntensity: 0.8 }), NL);
  scene.add(labStreaks); labStreaks.visible = false;
  const labP = [...Array(NL)].map((_, n) => ({ y: 3.8 + (n % 8) * 0.9, z: -4.5 + Math.floor(n / 8) * 2.2, ph: (n * 0.37) % 1 }));
  const lblTest = kit.label(scene, 'WIND TESTED', [LX, 13.5, LZ], 3.2); lblTest.visible = false;

  // ---------------- finale ----------------
  const HX = -95, HZ = 40;
  const hRod = kit.rod(scene, [HX, 0, HZ], [HX, CY, HZ], 1.2, P.accent, { unique: true }); hRod.visible = false;
  const hCap = kit.box(scene, [12, 1.2, 1.2], P.accent, [HX, CY - 0.6, HZ]); hCap.visible = false;
  const lbl160 = kit.label(scene, '160 m', [HX, CY + 18, HZ], 22); lbl160.visible = false;
  const wt = walkieTalkie(kit, scene, 95); wt.position.set(-150, 0, 0); wt.rotation.y = 0.5; wt.visible = false;
  const title = kit.label(scene, 'THE WALKIE-TALKIE', [0, CY + 52, CZ], 30); title.visible = false;
  const sub = kit.label(scene, '20 Fenchurch Street · London', [0, CY + 22, CZ], 12); sub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.4); next.visible = false;

  // labels always on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const tRise = T0(1) + 0.15, tMorph = T0(4) + 0.3;
  const tGusHot = T0(13), tBurn = T0(13) + 1.5, tFly = T0(13) + 2.3;

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(20) - 0.3, 1.6));
    sun.target.position.set(0, 0, 0);

    // tower rise + morph
    const rise = prog(t, tRise, 1.5, ease.out);
    tower.visible = t >= T0(1); tower.scale.y = Math.max(0.001, rise);
    hoard.visible = t < T0(1) + 0.6; siteCrane.group.visible = t < T0(4);
    setForm(prog(t, tMorph, 2.4, ease.inOut));
    // rent colours (S3) and 1x/2x floors (S5)
    const rent = t >= T0(3) && t < T0(4) + 0.6 ? prog(t, T0(3) + 0.3, 1.2) * (1 - prog(t, T0(4) + 0.1, 0.5)) : 0;
    floors.forEach(f => {
      const fr = f.i / (NF - 1);
      tmpC.copy(cBase).lerp(tmpC.clone().copy(cLow).lerp(cHigh, fr), rent);
      let em = rent * fr * 0.5;
      if (t >= T0(5) && t < T0(6) && (f.i === 0 || f.i === NF - 1)) { tmpC.set(0xff6b3d); em = 0.6; }
      f.sm.color.copy(tmpC); f.sm.emissive.copy(tmpC); f.sm.emissiveIntensity = em;
    });
    showPop(lblLow, t, T0(3) + 1.0, T0(4));
    showPop(lblHigh, t, T0(3) + 2.6, T0(4));
    const dk = prog(t, T0(5) + 0.2, 0.8, ease.out);
    kit.growRod(dimB, t >= T0(5) && t < T0(6) ? dk : 0); kit.growRod(dimT, t >= T0(5) && t < T0(6) ? prog(t, T0(5) + 0.8, 0.8, ease.out) : 0);
    showPop(lbl1x, t, T0(5) + 0.4, T0(6));
    showPop(lbl2x, t, at(/^twice/i, T0(5)) ?? T0(5) + 1.2, T0(6));

    // S6 cluster ring + planners
    ringM.visible = t >= T0(6) && t < T0(7); ringM.scale.setScalar(Math.max(0.01, prog(t, T0(6) + 0.2, 0.6, ease.back)));
    ringM.material.emissiveIntensity = 0.5 + 0.4 * Math.sin(t * 8);
    showPop(lblCluster, t, T0(6) + 0.3, T0(6) + D(6) * 0.55);
    planners.forEach((p, n) => { p.rotation.y = Math.sin(t * 2 + n) * 0.6; p.position.y = 0.06 + Math.abs(Math.sin(t * 6 + n)) * 0.1; });
    showPop(plannerBub, t, T0(6) + D(6) * 0.6, T0(7));

    // S7-S8 crown + garden
    const ck = prog(t, T0(7) + 0.1, 0.9, ease.back);
    crown.visible = t >= T0(7); crown.scale.set(1, Math.max(0.01, ck), 1); crown.position.y = HB * (1 - Math.max(0.01, ck));
    garden.visible = t >= T0(8) - 0.2;
    terraceTrees.forEach((tr, n) => { const k = prog(t, T0(8) + 0.1 + n * 0.06, 0.4, ease.back); tr.scale.setScalar(Math.max(0.01, k) * (0.6 + (n % 2) * 0.15)); });
    gardenPeople.forEach(o => { const vis_ = t >= T0(8) + 1.5 + o.ph * 0.05; o.p.visible = vis_; o.p.position.set(o.x0 + Math.sin(t * 0.5 + o.ph) * 3, HB + 0.3 + Math.abs(Math.sin(t * 6 + o.ph)) * 0.08, o.z0 + Math.cos(t * 0.4 + o.ph) * 2); });
    showPop(lblFree, t, T0(8) + 0.3, (at(/^10$/, T0(8)) ?? T0(8) + 3.5) - 0.05);
    showPop(lbl10m, t, at(/^10$/, T0(8)) ?? T0(8) + 3.5, T0(9));
    const lk = prog(t, T0(8) + 0.6, D(8) - 0.6, ease.inOut), ly = lerp(0, HB - 2, lk), li = Math.min(NF - 1, ly / FH);
    lift.visible = t >= T0(8) && t < T0(9); lift.position.set(floorP(li, 1).wx / 2 + 2.6, ly, floorP(li, 1).zc);

    // S9-S12 sun, rays, hot spot, Jaguar
    sunBall.visible = t >= T0(9) && t < T0(14);
    const beam = t >= T0(10) && t < T1(14) ? 1 - prog(t, T0(14) + 1.0, D(14) - 1.2) : 0;
    rays.forEach(r => {
      const on_ = t >= T0(10) && beam > 0.02;
      kit.growRod(r.inn, on_ ? prog(t, T0(10) + 0.2 + r.d * 0.04, 0.6, ease.out) : 0);
      kit.growRod(r.out, on_ ? prog(t, T0(10) + 0.9 + r.d * 0.05, 0.8, ease.out) * beam : 0);
    });
    rayMatOut.opacity = 0.7 * beam; rayMatIn.opacity = 0.45 * beam;
    const hk = prog(t, T0(10) + 1.6, 0.8) * beam;
    hot.visible = hk > 0.01 && t < T1(14); hot.material.opacity = 0.75 * hk; hot.material.emissiveIntensity = 1.0 + 0.6 * Math.sin(t * 9);
    hot.scale.set(0.6 + 0.4 * hk, 1, 0.6 + 0.4 * hk);
    shim.forEach((m, n) => { m.visible = hk > 0.3; const ph = ((t * 0.7 + n / 14) % 1); m.position.set(F.x + Math.cos(n * 2.3) * 4, ph * 8, F.z + Math.sin(n * 2.3) * 4); m.scale.setScalar(1 - ph); });
    showPop(lbl91, t, at(/^91/, T0(11)) ?? T0(11) + 2.6, T0(12));
    const melt = prog(t, T0(12) + 0.4, 2.6, ease.out);
    jag.visible = t < T0(14) + 3 || t >= T0(15);
    jag.scale.set(1 + 0.05 * melt, 1 - 0.28 * melt + 0.03 * Math.sin(t * 10) * (melt > 0 && melt < 1), 1 + 0.04 * melt);
    jagMat.color.set(0x1d4a33).lerp(new THREE.Color(0x6a3a20), melt * 0.7); jagMat.emissive.set(0xff5a1a); jagMat.emissiveIntensity = melt * 0.35 * (t < T0(14) ? 1 : 0);
    mirror.position.y = 1.0 - 1.0 * prog(t, T0(12) + 1.6, 0.5, ease.in); mirror.rotation.z = 1.2 * prog(t, T0(12) + 1.6, 0.5);
    smoke.forEach((m, n) => {
      const jOn = t >= T0(12) + 0.6 && t < T0(13);
      const gOn = t >= tBurn && t < T0(14);
      m.visible = jOn || gOn; if (!m.visible) return;
      const ph = ((t * 0.8 + n / 10) % 1);
      const base = jOn ? jag.position.clone().add(new THREE.Vector3(0, 1.8, 0)) : gus.position.clone().add(new THREE.Vector3(-1.6, 1.2, 0));
      m.position.copy(base).add(new THREE.Vector3(Math.sin(n * 3) * 0.8, ph * (jOn ? 6 : 3.5), Math.cos(n * 3) * 0.8));
      m.scale.setScalar((0.4 + ph) * (jOn ? 1.6 : 1)); m.material.opacity = 0.6 * (1 - ph);
    });
    showPop(lbl946, t, at(/^946/, T0(12)) ?? T0(12) + 3.3, T0(13));
    onlook.forEach((p, n) => { p.visible = t >= T0(10) && t < T0(14); p.rotation.y = Math.atan2(F.x - p.position.x, F.z - p.position.z) + Math.sin(t * 3 + n) * 0.2; p.position.y = Math.abs(Math.sin(t * 5 + n)) * 0.12; });

    // S13 Gus: glides into the hot spot, sits, smokes, bolts
    let gOn = false;
    if (t >= tGusHot && t < T0(14)) {
      gOn = true;
      const land = F.clone().add(new THREE.Vector3(-1.5, 0.15, -1));
      if (t < tFly) { const k = prog(t, tGusHot, 1.1, ease.out); gus.position.set(land.x + lerp(-22, 0, k), land.y + lerp(14, 0, k), land.z + lerp(-10, 0, k)); gus.rotation.set(0, 0.3 + (t > tBurn ? Math.sin(t * 30) * 0.15 : 0), 0); gus.userData.flap(t, k < 0.98); }
      else { const e = t - tFly; gus.position.set(land.x + e * 14, land.y + e * 12 + e * e * 6, land.z + e * 4); gus.rotation.set(0, -0.2, 0.4); gus.userData.flap(t, true); }
    } else if (t >= T0(21) - 0.6) {
      gOn = true; const k = prog(t, T0(21) - 0.6, 1.3, ease.out);
      gus.position.set(lerp(-40, 0, k), CY + lerp(25, 0, k), CZ + lerp(30, 0, k)); gus.rotation.set(0, 0.7 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    hotBub.position.copy(gus.position).add(new THREE.Vector3(0.2, 3.2, 0)); showPop(hotBub, t, tBurn, tFly + 0.4);

    // S14 fins (top-down)
    fins.forEach((f, n) => { const ta = T0(14) + 0.25 + (NF - f.i) * 0.07; const k = prog(t, ta, 0.4, ease.out); f.m.visible = t >= ta; f.m.scale.set(Math.max(0.01, k), 1, 1); });

    // S15 wind diving down the fat top
    const windOn = t >= T0(15) && t < T0(16);
    streaks.visible = windOn;
    if (windOn) {
      const d = new THREE.Object3D(), dv = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
      wind.forEach((o, n) => {
        const h = o.fi * FH, zf = southZ(o.fi, o.x) + 3, L1 = 120, Ltot = L1 + h + 60;
        const s = ((t - T0(15)) * 80 + o.ph * Ltot) % Ltot;
        let p, q;
        if (s < L1) { p = [o.x, h, zf + L1 - s]; q = [0, 0, -1]; }
        else if (s < L1 + h) { const y = h - (s - L1), fi = Math.max(0, y / FH); p = [o.x, y, southZ(Math.min(NF - 1, fi), o.x) + 3]; q = [0, -1, 0.15]; }
        else { const e = s - L1 - h; p = [o.x + o.side * e * 0.5, 1.2, southZ(0, o.x) + 3 + e * 0.85]; q = [o.side * 0.5, 0, 0.85]; }
        dv.set(...q).normalize(); d.position.set(...p); d.quaternion.setFromUnitVectors(X, dv); d.updateMatrix(); streaks.setMatrixAt(n, d.matrix);
      });
      streaks.instanceMatrix.needsUpdate = true;
    }
    const gst = t >= T0(15) + 0.8 && t < T0(16) + 0.3;
    gustPeople.forEach((p, n) => { p.visible = t >= T0(14); p.rotation.x = gst ? 0.35 + Math.sin(t * 9 + n) * 0.15 : 0; p.position.z = 58 + (n % 3) * 3 + (gst ? prog(t, T0(15) + 0.8, 2.5) * 6 : 0); });
    signs.forEach((g, n) => { g.rotation.x = Math.PI / 2 * prog(t, T0(15) + 1.0 + n * 0.25, 0.35, ease.in); g.visible = t >= T0(14); });
    showPop(lblDown, t, T0(15) + 0.6, T0(16));

    // S16 wind tunnel
    blades.rotation.x = t * 9;
    labStreaks.visible = t >= T0(16) && t < T0(17);
    if (labStreaks.visible) {
      const d = new THREE.Object3D();
      labP.forEach((o, n) => {
        const x = -14 + ((t * 0.6 + o.ph) % 1) * 28, near = Math.max(0, 1 - Math.hypot(x, o.z) / 5);
        d.position.set(LX + x, o.y - near * 2.5 * (o.y > 6 ? 1 : 0), LZ + o.z + Math.sign(o.z || 1) * near * 2.5); d.updateMatrix(); labStreaks.setMatrixAt(n, d.matrix);
      });
      labStreaks.instanceMatrix.needsUpdate = true;
    }
    engineers.forEach((p, n) => (p.rotation.y = Math.sin(t * 1.5 + n) * 0.5));
    showPop(lblTest, t, T0(16) + 1.2, T0(17));

    // S17-S18 inside the crown: glass thins when we fly in
    crownMat.opacity = t >= T0(17) + 0.6 && t < T0(19) ? 0.22 : (t >= T0(21) ? 0.72 : 0.55);

    // S19 height + walkie-talkie
    const hh = prog(t, T0(19) + 0.3, 1.6, ease.out);
    hRod.visible = t >= T0(19) && t < T0(20) && hh > 0.01; kit.growRod(hRod, hRod.visible ? hh : 0); hCap.visible = hRod.visible && hh > 0.98;
    showPop(lbl160, t, at(/^160/, T0(19)) ?? T0(19) + 1.8, T0(20));
    const tW = (at(/^walkie/i, T0(19)) ?? T0(19) + 4.3) - 0.3;
    wt.visible = t >= tW && t < T0(20);
    if (wt.visible) { const k = prog(t, tW, 0.6, ease.back); wt.scale.setScalar(Math.max(0.01, k)); wt.rotation.y = 0.5 + Math.sin(t * 2) * 0.15; wt.rotation.z = Math.sin(t * 3) * 0.05; }

    // titles
    showPop(title, t, T0(20) + 0.5, T0(21));
    showPop(sub, t, T0(20) + 1.0, T0(21));
    next.position.set(gus.position.x + 0.6, gus.position.y + 3.4, gus.position.z); showPop(next, t, T0(21) + 0.7, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => {                                                       // S0 hook: fast and low along Eastcheap
    const x = lerp(330, 40, u), y = lerp(4.5, 14, u * u);
    return { pos: [x, y, 72], look: [x - 60, lerp(5, 30, u * u), lerp(72, 30, u * u)] };
  });
  dir.add({ t0: T0(1), from: { pos: [-62, 3, 92], look: [0, 60, 0] }, to: { pos: [-48, 8, 78], look: [0, 115, 0] }, fov: 62, push: 0.05 })
    .add({ t0: T0(2), from: { pos: [48, HB + 22, 66], look: [10, HB + 1, 4] }, to: { pos: [26, HB + 9, 36], look: [8, HB + 1, 4] }, push: 0.05 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 5], radius: 225, radius2: 190, height: 40, height2: 85, a0: -0.9, a1: 0.5, lookY: 80 }, push: 0 })
    .add({ t0: T0(5), from: { pos: [255, 70, 45], look: [0, 88, 10] }, to: { pos: [225, 92, 5], look: [0, 88, 10] }, drift: 0.2, push: 0.04, fov: 58 })
    .add({ t0: T0(6), from: { pos: [180, 210, 300], look: [60, 60, -150] }, to: { pos: [0, 5, 62], look: [-12, 3.5, 45] }, ease: ease.inOut, push: 0, drift: 0.1 })
    .add({ t0: T0(7), orbit: { center: [0, HB, 8], radius: 95, radius2: 70, height: 32, height2: 20, a0: 0.8, a1: -0.5, lookY: 6 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [70, 12, 230], look: [0, 95, 20] }, to: { pos: [40, 30, 175], look: [10, 60, 50] }, push: 0.05, drift: 0.2 });
  dir.follow(T0(3), (t, u) => path([
    [[52, 4, 72], [0, 18, 16]],
    [[60, 70, 82], [0, 80, 16]],
    [[50, 140, 78], [0, 128, 16]],
  ], u));
  dir.follow(T0(11), (t, u) => path([
    [[F.x + 55, 20, F.z + 2], [F.x, 3, F.z]],
    [[F.x + 26, 8, F.z + 6], [F.x, 1.5, F.z]],
    [[F.x + 13, 4, F.z + 8], [F.x + 2, 1.2, F.z + 2]],
  ], u));
  dir.add({ t0: T0(13), from: { pos: [F.x + 10, 5, F.z + 12], look: [F.x - 2, 1.5, F.z - 1] }, to: { pos: [F.x + 6, 3, F.z + 8], look: [F.x - 1, 2.5, F.z - 1] }, push: 0, drift: 0.4 })
    .add({ t0: T0(14), from: { pos: [70, 55, 125], look: [0, 110, 30] }, to: { pos: [-40, 75, 105], look: [0, 125, 30] }, drift: 0.15 })
    .add({ t0: T0(15), from: { pos: [-14, 9, 80], look: [0, 55, 25] }, to: { pos: [6, 3.5, 72], look: [-2, 11, 38] }, drift: 0.15 })
    .add({ t0: T0(16), from: { pos: [LX + 30, 14, LZ + 30], look: [LX, 5, LZ] }, to: { pos: [LX + 12, 8, LZ + 16], look: [LX, 5, LZ] }, drift: 0.4, push: 0 });
  dir.follow(T0(17), (t, u) => path([
    [[90, HB + 30, 120], [0, HB + 4, 10]],
    [[30, HB + 9, 52], [0, HB + 4, 0]],
    [[8, HB + 5, 24], [-4, HB + 4, -30]],
    [[-12, HB + 4, 16], [10, HB + 6, -80]],
  ], u));
  dir.add({ t0: T0(19), from: { pos: [-330, 72, 300], look: [-110, 80, 45] }, to: { pos: [-235, 80, 205], look: [-110, 92, 45] }, fov: 55, drift: 0.35 });
  dir.follow(T0(20), (t) => {
    const gp = [0, CY + 1.5, CZ];
    if (t < T0(21)) {                                                             // S20 hero push at golden hour
      const k = ease.cruise(clamp((t - T0(20)) / (T0(21) - T0(20))));
      return { pos: [lerp(-215, -165, k), lerp(28, 55, k), lerp(265, 215, k)], look: [0, lerp(95, 105, k), 0] };
    }
    const k = ease.out(clamp((t - T0(21)) / 1.6)), a = 0.65 - 0.5 * clamp((t - T0(21)) / (timing.duration - T0(21)));
    const near = [gp[0] + Math.sin(a) * 17, gp[1] + 8, gp[2] + Math.cos(a) * 17];
    const far = [-165, 55, 215];
    return { pos: far.map((v, j) => lerp(v, near[j], k) + (j === 1 ? 35 * Math.sin(Math.PI * k) : 0)), look: [0, lerp(105, gp[1], k), lerp(0, gp[2], k)] };
  });

  // punch-zooms on the punchlines and the numbers
  dir.punch([T0(2), at(/^twice/i, T0(5)), T0(7), at(/^10$/, T0(8)), T0(9), at(/^91/, T0(11)), at(/^946/, T0(12)), tBurn, at(/^10$/, T0(14)), T0(15) + 0.8,
    at(/^160/, T0(19)), (at(/^walkie/i, T0(19)) ?? null), T0(20) + 0.5].filter(x => x != null && !isNaN(x)).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 1.0, T0(3) + 1.6, T0(5) + 0.4, at(/^twice/i, T0(5)), T0(6) + D(6) * 0.6, T0(8) + 0.3, at(/^10$/, T0(8)), at(/^91/, T0(11)), at(/^946/, T0(12)), tBurn,
    T0(15) + 0.6, T0(16) + 1.2, at(/^160/, T0(19)), T0(20) + 0.5, T0(21) + 0.7].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tRise + 1.2, type: 'thud' }, { t: T0(7) + 0.5, type: 'ding' }, { t: T0(10) + 1.6, type: 'ding' }, { t: T0(14) + 1.2, type: 'ding' }, { t: (at(/^walkie/i, T0(19)) ?? T0(19) + 4.3) - 0.3, type: "pop" });

  // framing check: are close shots blocked by the city?
  const occ = []; cityG.traverse(o => o.isMesh && occ.push(o)); cluster.traverse(o => o.isMesh && occ.push(o));
  const check = (name, tt, target) => { dir.apply(tt); scene.updateMatrixWorld(true); if (!kit.isClear(occ, camera.position.toArray(), target, 1.0)) console.error(`BLOCKED: ${name} @${tt.toFixed(1)}`); };
  [[0.5, [260, 5, 72]], [2.5, [100, 8, 60]], [T0(1) + 1, [0, 60, 0]], [T0(3) + 1, [0, 18, 16]], [T0(3) + 3, [0, 100, 16]], [T0(4) + 1, [0, 75, 0]], [T0(5) + 1, [0, 75, 10]], [T0(6) + 0.5, [60, 60, -150]], [T0(6) + 3, [-12, 3.5, 45]],
    [T0(9) + 1, [0, 95, 20]], [T0(11) + 1, F.toArray()], [T0(12) + 2, F.toArray()], [T0(14) + 1, [0, 110, 30]], [T0(15) + 1, [0, 45, 25]], [T0(15) + 3, [-2, 16, 30]], [T0(19) + 1, [-110, 90, 45]], [T0(20) + 1, [0, 95, 0]]]
    .forEach(([tt, tg]) => check('shot', tt, tg));

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
