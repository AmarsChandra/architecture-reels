// Multihalle Mannheim — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m, ground y = 0. The hall sits at the park centre: main dome at (0,0), restaurant dome to the west (-x),
// arms linking them and running east. The garden-show flowerbeds (hook corridor) lie to the south (+z).
// The timber grid: nodes (i,j) with plan position C + A*(i*e1 + j*e2); e1/e2 open from 45 deg (flat squares) to 34 deg (diamonds).
import { withFollow, placeHud, checkLabels, inst } from './lib.js';

const DEBUG = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const sm = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const W = words || [];
  const wordIn = (i, re) => (W.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s <= T1(i) + 0.05) || {}).s;
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  scene.fog.near = 320; scene.fog.far = 1400;
  camera.far = 4000; camera.updateProjectionMatrix();
  const rP = rng(11);

  // ======================= roof shape (height field) =======================
  const comps = [
    { cx: 0, cz: 0, rx: 36, rz: 30, H: 19, r: 0.15 },
    { cx: -70, cz: 18, rx: 18, rz: 16, H: 11, r: 0 },
    { cx: -37, cz: 9, rx: 27, rz: 9, H: 8, r: -0.24 },
    { cx: 44, cz: -17, rx: 21, rz: 8.5, H: 7, r: -0.42 },
    { cx: 8, cz: 38, rx: 7.5, rz: 15, H: 6, r: 0.2 },
  ];
  const hF = (x, z) => {
    let s = 0;
    for (const c of comps) {
      const dx = x - c.cx, dz = z - c.cz, cs = Math.cos(c.r), sn = Math.sin(c.r);
      const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs, d2 = (lx / c.rx) ** 2 + (lz / c.rz) ** 2;
      if (d2 < 1) s += (c.H * Math.pow(1 - d2, 0.55)) ** 4;
    }
    return Math.pow(s, 0.25);
  };

  // ======================= ground, park, city =======================
  kit.plane(scene, [3000, 3000], 0x9cc77a, [0, 0, 0]);
  const outdoor = [];
  // site lawn (slightly different green) + paths
  const lawn = new THREE.Mesh(new THREE.CircleGeometry(120, 48), kit.mat(0xa6cf82)); lawn.rotation.x = -Math.PI / 2; lawn.position.y = 0.02; lawn.receiveShadow = true; scene.add(lawn);
  const pathM = kit.mat(0xe3d6b8);
  const paths = [];
  const addPath = (a, b, w) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); const m = new THREE.Mesh(new THREE.PlaneGeometry(L, w), pathM); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(dz, dx); m.position.set((a[0] + b[0]) / 2, 0.04, (a[1] + b[1]) / 2); m.receiveShadow = true; scene.add(m); paths.push(m); };
  addPath([0, 250], [0, 58], 4);
  addPath([-250, -120], [250, -120], 5);
  addPath([140, 250], [140, -250], 4);
  addPath([-200, 200], [-110, 40], 4);
  // lake + fountain
  const lake = new THREE.Mesh(new THREE.CircleGeometry(55, 40), kit.mat(style.PALETTE.water, { roughness: 0.3, metalness: 0.1 })); lake.rotation.x = -Math.PI / 2; lake.scale.set(1.5, 1, 1); lake.position.set(160, 0.05, 140); scene.add(lake);
  const fountain = []; for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), kit.mat(0xffffff, { roughness: 0.4 })); scene.add(m); fountain.push({ m, a: k / 40 * 6.28, ph: rP() }); }
  on(t => fountain.forEach(f => { const lt = (t * 0.7 + f.ph) % 1; f.m.position.set(160 + Math.cos(f.a) * lt * 6, 0.1 + 16 * lt - 18 * lt * lt, 140 + Math.sin(f.a) * lt * 6); }));
  // city around the park + ring roads with cars + a tram
  for (const r of [[-700, -700, 700, -280], [-700, 280, 700, 700], [-700, -280, -280, 280], [280, -280, 700, 280]]) outdoor.push(kit.city(scene, r, { seed: 4 + r[0] % 7, minH: 10, maxH: 42, cell: 22, fill: 0.85 }));
  const roadM = kit.mat(0x6d7178);
  for (const [w, d, x, z] of [[600, 14, 0, -262], [600, 14, 0, 262], [14, 600, -262, 0], [14, 600, 262, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roadM); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.05, z); scene.add(m); }
  const cars = [];
  for (let n = 0; n < 28; n++) { const side = n % 4; cars.push({ g: kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7]), side, off: rP() * 600, v: 9 + rP() * 6, lane: n % 2 ? 3 : -3 }); }
  on(t => cars.forEach(c => {
    const s = ((c.off + t * c.v * (c.lane > 0 ? 1 : -1)) % 600 + 600) % 600 - 300;
    if (c.side === 0) { c.g.position.set(s, 0, -262 + c.lane); c.g.rotation.y = c.lane > 0 ? 0 : Math.PI; }
    else if (c.side === 1) { c.g.position.set(s, 0, 262 + c.lane); c.g.rotation.y = c.lane > 0 ? 0 : Math.PI; }
    else if (c.side === 2) { c.g.position.set(-262 + c.lane, 0, s); c.g.rotation.y = c.lane > 0 ? -Math.PI / 2 : Math.PI / 2; }
    else { c.g.position.set(262 + c.lane, 0, s); c.g.rotation.y = c.lane > 0 ? -Math.PI / 2 : Math.PI / 2; }
  }));
  const tram = new THREE.Group(); scene.add(tram);
  for (let k = 0; k < 3; k++) { kit.box(tram, [9, 3, 2.6], 0xf2f0ea, [k * 9.6, 0.4, 0]); kit.box(tram, [9.02, 1.0, 2.62], 0x3f7fc0, [k * 9.6, 1.9, 0]); kit.box(tram, [9.04, 0.4, 2.64], 0xf2c14e, [k * 9.6, 0.6, 0]); }
  on(t => { tram.position.set(-300 + ((t * 13) % 600), 0, -256); });

  // trees (avoid the hall + flat grid area and the hook corridor)
  const trunks = [], crowns = [];
  const addTree = (x, z, s) => { trunks.push({ p: [x, 1.2 * s, z], s: [0.5 * s, 2.4 * s, 0.5 * s], c: 0x8a6a4a }); crowns.push({ p: [x, 4.2 * s, z], s: [3.6 * s, 3.4 * s, 3.6 * s], r: rP() * 6, c: [0x5f9a48, 0x6faa55, 0x4f8a40, 0x7cb35c][Math.floor(rP() * 4)] }); };
  for (let n = 0; n < 9000 && trunks.length < 700; n++) {
    const x = -250 + rP() * 500, z = -250 + rP() * 500;
    if (Math.hypot(x / 1.15, z) < 112) continue;
    if (Math.abs(x) < 40 && z > 50) continue;
    if (Math.hypot((x - 160) / 1.5, z - 140) < 60) continue;
    addTree(x, z, 0.9 + rP() * 0.6);
  }
  for (let z = 70; z < 240; z += 9) for (const sd of [-1, 1]) addTree(sd * (36 + rP() * 3), z + rP() * 3, 1.1 + rP() * 0.3);
  outdoor.push(inst(scene, kit.mat(0xffffff), trunks, new THREE.CylinderGeometry(0.5, 0.5, 1, 6)), inst(scene, kit.mat(0xffffff, { flatShading: true }), crowns, new THREE.IcosahedronGeometry(0.5, 0)));
  // flowerbeds: the hook corridor (rows across the flight path) + beds around the site
  const FCOL = [0xe8402f, 0xf2c14e, 0x9b5fd1, 0xffffff, 0xff8a3d, 0xe85c9a, 0x4f8fd6];
  const flowers = [], bedSoil = [];
  for (let z = 72, r = 0; z < 240; z += 1.7, r++) {
    const col = FCOL[Math.floor(r / 2) % FCOL.length];
    for (let x = -31; x < 31; x += 0.75) { if (Math.abs(x) < 2.4) continue; const s = 0.45 + rP() * 0.25; flowers.push({ p: [x + rP() * 0.3, 0.35 + rP() * 0.2, z + rP() * 0.3], s: [s, s, s], r: rP() * 6, c: col }); }
    bedSoil.push({ p: [0, 0.03, z], s: [62, 0.06, 1.2], c: 0x7a5a3e });
  }
  // round beds near the site (these wilt in S3)
  const wiltBeds = [];
  [[-30, 60], [30, 62], [64, 40], [-66, 48], [80, -40], [-20, -50]].forEach(([bx, bz], bi) => {
    for (let n = 0; n < 160; n++) { const a = rP() * 6.28, rr = Math.sqrt(rP()) * 5.5, s = 0.5 + rP() * 0.3; wiltBeds.push(flowers.length); flowers.push({ p: [bx + Math.cos(a) * rr, 0.4, bz + Math.sin(a) * rr], s: [s, s, s], r: rP() * 6, c: FCOL[(bi + Math.floor(rr / 2)) % FCOL.length] }); }
    bedSoil.push({ p: [bx, 0.03, bz], s: [12, 0.06, 12], c: 0x7a5a3e });
  });
  const flowerInst = inst(scene, kit.mat(0xffffff, { flatShading: true }), flowers, new THREE.IcosahedronGeometry(0.5, 0), false);
  inst(scene, kit.mat(0xffffff), bedSoil, null, false);
  const _o = new THREE.Object3D(), _c = new THREE.Color();
  const wiltSet = new Set(wiltBeds);
  let lastWilt = -1;
  const setWilt = k => {
    if (Math.abs(k - lastWilt) < 0.01) return; lastWilt = k;
    for (const i of wiltSet) { const f = flowers[i]; _o.position.set(f.p[0], f.p[1] * (1 - 0.7 * k), f.p[2]); _o.rotation.set(0, f.r, 0); _o.scale.set(f.s[0], f.s[1] * (1 - 0.6 * k), f.s[2]); _o.updateMatrix(); flowerInst.setMatrixAt(i, _o.matrix); flowerInst.setColorAt(i, _c.set(f.c).lerp(new THREE.Color(0x8a6a3a), k * 0.85)); }
    flowerInst.instanceMatrix.needsUpdate = true; flowerInst.instanceColor.needsUpdate = true;
  };
  // garden-show tents near the lake
  const tents = [];
  for (let n = 0; n < 10; n++) tents.push({ p: [110 + (n % 5) * 16, 4, 60 + Math.floor(n / 5) * 18], s: [9, 8, 9], r: Math.PI / 4, c: n % 3 ? 0xffffff : 0xf2d27a });
  inst(scene, kit.mat(0xffffff), tents, new THREE.ConeGeometry(0.7, 1, 4));
  // visitors: walkers on the corridor path + around the park
  const walkers = [];
  for (let n = 0; n < 26; n++) walkers.push({ m: kit.person(scene, [0, 0, 0]), z0: 60 + rP() * 190, x: (rP() - 0.5) * 3.2, v: (rP() > 0.5 ? 1 : -1) * (1.1 + rP() * 0.5) });
  on(t => walkers.forEach((w, n) => { const z = 62 + (((w.z0 - 62) + t * w.v) % 186 + 186) % 186; w.m.position.set(w.x, Math.abs(Math.sin(t * 7 + n)) * 0.08, z); w.m.visible = t < T0(4) || t > T0(15); }));
  const parkPeople = kit.crowd(scene, 50, [60, -100, 220, 40], 0, 5).concat(kit.crowd(scene, 30, [-200, -110, -90, 20], 0, 6));

  // ======================= naive box (S2-S3) =======================
  const box = new THREE.Group(); scene.add(box);
  kit.box(box, [74, 1.6, 62], 0x9aa1a8, [0, 9, 0]);
  kit.box(box, [74.4, 0.5, 62.4], 0x7d848b, [0, 10.6, 0]);
  for (let x = -33; x <= 33; x += 11) for (let z = -27; z <= 27; z += 9) kit.box(box, [0.7, 9, 0.7], 0x6d747b, [x, 0, z]);
  for (let x = -34; x <= 34; x += 4) kit.box(box, [0.25, 1.4, 62.2], 0x8a9198, [x, 9.1, 0]);
  const boxPeople = [[-12, 40], [-6, 43], [3, 41], [9, 44], [15, 40], [-18, 45], [21, 43]].map(([x, z]) => kit.person(scene, [x, 0, z]));
  const meh = kit.bubble(scene, 'Meh.', [0, 0, 0], 1); meh.name = 'meh';

  // ======================= timber grid (the gridshell) =======================
  const A = 1.0, ALF0 = Math.PI / 4, ALF1 = 34 * Math.PI / 180, N = 150;
  const nodeIdx = new Map(), nodes = [];
  const key = (i, j) => i * 1000 + j;
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
    const x = A * Math.cos(ALF1) * (i + j), z = A * Math.sin(ALF1) * (i - j);
    if (Math.abs(x) > 110 || Math.abs(z) > 60) continue;
    const h = hF(x, z); if (h < 0.25) continue;
    nodeIdx.set(key(i, j), nodes.length); nodes.push({ i, j, h, fx: x, fz: z });
  }
  const segA = [], segB = [];
  nodes.forEach((n, k) => { const a = nodeIdx.get(key(n.i + 1, n.j)), b = nodeIdx.get(key(n.i, n.j + 1)); if (a != null) segA.push([k, a]); if (b != null) segB.push([k, b]); });
  const NP = new Float32Array(nodes.length * 3);
  // flat-sweep order (S8): by flat x
  const LAYC = [-6, 24];
  const flatX = n => Math.hypot(A * Math.cos(ALF0) * (n.i + n.j) - LAYC[0], A * Math.sin(ALF0) * (n.i - n.j) - LAYC[1]);
  const fxMin = 0, fxMax = Math.max(...nodes.map(flatX));
  const LT = 0.13;
  const lathA = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xc99d62), segA.length);
  const lathB = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xb48850), segB.length);
  [lathA, lathB].forEach(m => { m.castShadow = true; m.receiveShadow = true; scene.add(m); });
  outdoor.push(lathA, lathB);
  // per-instance colours (fresh laths in the restoration shot)
  const freshC = new THREE.Color(0xf0d6a2);
  const baseA = new THREE.Color(0xffffff);
  segA.forEach((s, k) => lathA.setColorAt(k, baseA)); segB.forEach((s, k) => lathB.setColorAt(k, baseA));
  const _A = new THREE.Vector3(), _B = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(), X1 = new THREE.Vector3(1, 0, 0);
  const DIPC = [6, 4];
  let gridKey = '';
  function setGrid(hk, shK, lay, dip) {
    const kk = `${hk.toFixed(4)}|${shK.toFixed(4)}|${lay.toFixed(3)}|${dip.toFixed(4)}`;
    if (kk === gridKey) return; gridKey = kk;
    const al = lerp(ALF0, ALF1, shK), ca = Math.cos(al), sa = Math.sin(al);
    nodes.forEach((n, k) => {
      const x = A * ca * (n.i + n.j), z = A * sa * (n.i - n.j);
      let y = n.h * hk + 0.07;
      if (dip) { const r2 = (x - DIPC[0]) ** 2 + (z - DIPC[1]) ** 2; y -= dip * Math.exp(-r2 / 120); }
      NP[k * 3] = x; NP[k * 3 + 1] = y; NP[k * 3 + 2] = z;
    });
    const laySweep = lerp(fxMin, fxMax + 2, Math.pow(lay, 1.6));
    const put = (mesh, list, off) => {
      list.forEach(([a, b], k) => {
        _A.set(NP[a * 3], NP[a * 3 + 1] + off, NP[a * 3 + 2]); _B.set(NP[b * 3], NP[b * 3 + 1] + off, NP[b * 3 + 2]);
        _d.subVectors(_B, _A); const L = _d.length(); _d.divideScalar(L);
        const vis = lay >= 1 || flatX(nodes[a]) < laySweep;
        _q.setFromUnitVectors(X1, _d); _s.set(vis ? L + LT : 1e-4, vis ? LT : 1e-4, vis ? LT : 1e-4);
        _A.add(_B).multiplyScalar(0.5);
        _m.compose(_A, _q, _s); mesh.setMatrixAt(k, _m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    };
    put(lathA, segA, 0); put(lathB, segB, LT);
  }
  const nodeAt = (x, z) => { let best = 0, bd = 1e9; nodes.forEach((n, k) => { const d = (n.fx - x) ** 2 + (n.fz - z) ** 2; if (d < bd) { bd = d; best = k; } }); return best; };
  const NPv = k => V3(NP[k * 3], NP[k * 3 + 1], NP[k * 3 + 2]);
  // highlighted cells (S8 squares, S10 diamonds)
  const cellNodes = [];
  {
    const c0 = nodes[nodeAt(-4, 22)];
    for (const [di, dj] of [[0, 0], [2, 1], [1, -2], [-2, 1], [3, -1], [-1, -3], [-3, -1], [1, 3]]) {
      const ks = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => nodeIdx.get(key(c0.i + di + a, c0.j + dj + b)));
      if (ks.every(k => k != null)) cellNodes.push(ks);
    }
  }
  const cellGeo = new THREE.BufferGeometry(); cellGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cellNodes.length * 18), 3));
  const cellMesh = new THREE.Mesh(cellGeo, new THREE.MeshStandardMaterial({ color: 0xff6b3d, emissive: 0xff5a1a, emissiveIntensity: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
  cellMesh.frustumCulled = false; scene.add(cellMesh);
  const setCells = () => {
    const p = cellGeo.attributes.position.array; let o = 0;
    cellNodes.forEach(ks => { const v = ks.map(k => [NP[k * 3], NP[k * 3 + 1] + LT * 2.2, NP[k * 3 + 2]]); for (const idx of [0, 1, 2, 0, 2, 3]) { p[o++] = v[idx][0]; p[o++] = v[idx][1]; p[o++] = v[idx][2]; } });
    cellGeo.attributes.position.needsUpdate = true; cellGeo.computeVertexNormals();
  };

  // ======================= hanging chain net (S4-S6) =======================
  const YH = 27, YM = YH / 2, CS = 4;
  const cn = [], cnIdx = new Map();
  for (let x = -96; x <= 72; x += CS) for (let z = -48; z <= 56; z += CS) { const h = hF(x, z); if (h < 0.3) continue; cnIdx.set(`${x},${z}`, cn.length); cn.push({ x, z, h }); }
  const cseg = [];
  cn.forEach((n, k) => { for (const [dx, dz] of [[CS, 0], [0, CS]]) { const b = cnIdx.get(`${n.x + dx},${n.z + dz}`); if (b != null) cseg.push([k, b]); } });
  const edgeN = cn.filter(n => [[CS, 0], [-CS, 0], [0, CS], [0, -CS]].some(([dx, dz]) => !cnIdx.has(`${n.x + dx},${n.z + dz}`)));
  const LINKS = 3;
  const linkMesh = new THREE.InstancedMesh(new THREE.TorusGeometry(0.5, 0.11, 6, 12), kit.mat(0xb9c2cc, { metalness: 0.6, roughness: 0.35 }), cseg.length * LINKS);
  linkMesh.castShadow = true; scene.add(linkMesh);
  const posts = edgeN.map(n => { const g = new THREE.Group(); scene.add(g); kit.box(g, [0.35, YH, 0.35], 0x6b4a30, [0, 0, 0]); kit.box(g, [0.9, 0.5, 0.9], 0x3a3f47, [0, YH - 0.2, 0]); g.position.set(n.x, 0, -n.z); return g; });
  const CNP = new Float32Array(cn.length * 3);
  const qRoll = new THREE.Quaternion().setFromAxisAngle(X1, Math.PI / 2), _q2 = new THREE.Quaternion();
  function setNet(drop, sag, sway, t, flip) {
    const ph = flip * Math.PI, cp = Math.cos(ph), sp = Math.sin(ph);
    cn.forEach((n, k) => {
      let y = YH + 34 * (1 - drop) - n.h * sag + sway * Math.sin(t * 2.6 + n.x * 0.08) * Math.sin(Math.PI * n.h / 20) * 1.2;
      const z = -n.z, ry = y - YM;
      CNP[k * 3] = n.x; CNP[k * 3 + 1] = YM + ry * cp - z * sp; CNP[k * 3 + 2] = ry * sp + z * cp;
    });
    cseg.forEach(([a, b], k) => {
      _A.set(CNP[a * 3], CNP[a * 3 + 1], CNP[a * 3 + 2]); _B.set(CNP[b * 3], CNP[b * 3 + 1], CNP[b * 3 + 2]);
      _d.subVectors(_B, _A); const L = _d.length(); _d.divideScalar(L);
      _q.setFromUnitVectors(X1, _d);
      for (let l = 0; l < LINKS; l++) {
        const f = (l + 0.5) / LINKS; _s.copy(_A).addScaledVector(_d, L * f);
        _q2.copy(_q); if (l % 2) _q2.multiply(qRoll);
        _m.compose(_s, _q2, new THREE.Vector3(L / LINKS * 1.25, 0.55, 1)); linkMesh.setMatrixAt(k * LINKS + l, _m);
      }
    });
    linkMesh.instanceMatrix.needsUpdate = true;
  }
  // force arrows on a few strands near the camera focus
  const arrowM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.5 });
  const arrowM2 = new THREE.MeshStandardMaterial({ color: 0xff6b3d, emissive: 0xff5a1a, emissiveIntensity: 0.7 });
  const arrowSegs = cseg.map((s, k) => ({ s, k, d: Math.hypot(cn[s[0]].x - 4, cn[s[0]].z + 2) })).sort((a, b) => a.d - b.d).slice(0, 26).map(o => o.s);
  const arrows = arrowSegs.map(() => [0, 1].map(() => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.4, 8), arrowM); scene.add(m); return m; }));
  const _up = new THREE.Vector3(0, 1, 0);
  function setArrows(k, mode) {
    arrows.forEach((pair, n) => {
      const [a, b] = arrowSegs[n];
      _A.set(CNP[a * 3], CNP[a * 3 + 1], CNP[a * 3 + 2]); _B.set(CNP[b * 3], CNP[b * 3 + 1], CNP[b * 3 + 2]);
      _d.subVectors(_B, _A).normalize();
      pair.forEach((m, e) => {
        m.visible = k > 0.01; if (!m.visible) return;
        m.material = mode ? arrowM2 : arrowM;
        const out = e ? _d.clone() : _d.clone().negate();            // tension: tips point away from the middle
        const dirv = mode ? out.clone().negate() : out;               // compression: tips point to the middle
        const p = _A.clone().lerp(_B, e ? 0.82 : 0.18);
        m.position.copy(p).addScaledVector(out, mode ? 0.9 : 0.4);
        m.quaternion.setFromUnitVectors(_up, dirv); m.scale.setScalar(k);
      });
    });
  }

  // ======================= lath stack (S7) =======================
  const STK = V3(58, 0, 46);
  const stack = new THREE.Group(); stack.position.copy(STK); scene.add(stack);
  kit.box(stack, [9, 0.3, 2.4], 0x8a6a4a, [0, 0, 0]);
  const stackLaths = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 14; c++) stackLaths.push({ p: [0, 0.45 + r * 0.16, -1.05 + c * 0.16], s: [8.6 + (c * 7 + r * 3) % 5 * 0.1, 0.14, 0.14], c: [0xc99d62, 0xd4a970, 0xbf9257][(r + c) % 3] });
  inst(stack, kit.mat(0xffffff), stackLaths);
  const slideLath = kit.box(stack, [8.8, 0.14, 0.14], 0xdcb47a, [0, 0, 0], { center: true });
  const carriers = [0, 1, 2].map(n => { const m = kit.person(scene, [0, 0, 0]); const l = kit.box(m, [5, 0.14, 0.14], 0xdcb47a, [0, 1.45, 0.3], { center: true }); return m; });
  on(t => carriers.forEach((m, n) => { m.visible = inS(t, 7); const x = STK.x - 14 + ((t - T0(7)) * 3.2 + n * 6) % 22; m.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.08, STK.z + 2.3 + n % 2 * 0.8); }));
  const stackDim = [kit.box(scene, [0.03, 0.03, 0.03], 0xffd23a, [0, 0, 0], { center: true, emissive: 0xffb000, emissiveIntensity: 0.7 })];

  // ======================= towers + forklifts (S9-S11) =======================
  const towerSpots = [[0, 0], [-15, 9], [14, -9], [15, 11], [-13, -11], [-70, 18], [-38, 9], [42, -16], [-2, 18], [2, -19]];
  const towers = towerSpots.map(([x, z]) => {
    const k = nodeAt(x, z);
    const g = new THREE.Group(); scene.add(g);
    const post = []; for (const [a, b] of [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]]) post.push(kit.box(g, [0.14, 1, 0.14], 0xd9dde2, [a, 0, b]));
    const rings = []; for (let y = 1.5; y < 20; y += 1.5) { const r = new THREE.Group(); r.position.y = y; g.add(r); for (const [w, d, a, b] of [[1.7, 0.08, 0, -0.8], [1.7, 0.08, 0, 0.8], [0.08, 1.7, -0.8, 0], [0.08, 1.7, 0.8, 0]]) kit.box(r, [w, 0.08, d], 0xc0c6cc, [a, 0, b]); const br = kit.box(r, [2.2, 0.06, 0.06], 0xe8402f, [0, -0.7, 0.8]); br.rotation.z = 0.7; rings.push(r); }
    const pad = kit.box(g, [2.0, 0.25, 2.0], 0x6b4a30, [0, 0, 0]);
    // forklift
    const fl = new THREE.Group(); scene.add(fl);
    kit.box(fl, [2.4, 1.1, 1.5], 0xf28c28, [0, 0.35, 0]);
    kit.box(fl, [0.9, 0.9, 1.4], 0x3a3f47, [-0.9, 1.45, 0]);
    for (const s of [1, -1]) kit.rod(fl, [-0.4, 1.45, s * 0.65], [-0.4, 2.6, s * 0.65], 0.05, 0x222222), kit.rod(fl, [-1.35, 1.45, s * 0.65], [-1.35, 2.6, s * 0.65], 0.05, 0x222222);
    kit.box(fl, [1.0, 0.1, 1.45], 0x222222, [-0.88, 2.6, 0]);
    for (const s of [1, -1]) kit.box(fl, [0.12, 3.2, 0.12], 0x555b61, [1.35, 0.2, s * 0.45]);
    for (const [dx, dz] of [[0.8, 0.75], [-0.8, 0.75], [0.8, -0.75], [-0.8, -0.75]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.25, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.35, dz); fl.add(w); }
    return { k, g, post, rings, pad, fl, ang: Math.atan2(z, x) + 0.6 };
  });
  const workers = [];
  for (let n = 0; n < 14; n++) { const m = kit.person(scene, [0, 0, 0]); const hat = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xf2c14e)); hat.position.y = 1.62; m.add(hat); workers.push(m); }
  const flashes = []; for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshBasicMaterial({ color: 0xfff2a0 })); scene.add(m); flashes.push({ m, k: 0, ph: rP() }); }

  // ======================= gag: Gus pole-vaults with a lath (S12) =======================
  const gus = kit.pigeon(scene, 0.8);
  const VB = V3(30, 0, 38);                  // plant point; he runs in along -z toward the hall
  const vaultSeg = []; const NVS = 12, VL = 3.4;
  for (let k = 0; k < NVS; k++) vaultSeg.push(kit.box(scene, [VL / NVS + 0.03, 0.09, 0.09], 0xdcb47a, [0, 0, 0], { center: true }));
  const vBub = kit.bubble(scene, 'Bendy...', [0, 0, 0], 1); vBub.name = 'bendy';
  const lathPts = (phi0, kap) => {                     // arc from VB heading -z, start angle phi0 above horizontal, curvature kap (bends forward/down)
    const pts = [];
    for (let k = 0; k <= NVS; k++) {
      const s = VL * k / NVS, a = phi0 - kap * s;
      let x, y;
      if (Math.abs(kap) < 1e-4) { x = Math.cos(phi0) * s; y = Math.sin(phi0) * s; }
      else { x = (Math.sin(phi0) - Math.sin(a)) / kap; y = (Math.cos(a) - Math.cos(phi0)) / kap; }
      pts.push(V3(VB.x, VB.y + y, VB.z - x));
    }
    return pts;
  };
  const setLath = pts => vaultSeg.forEach((m, k) => { const a = pts[k], b = pts[k + 1]; m.position.copy(a).add(b).multiplyScalar(0.5); _d.subVectors(b, a).normalize(); m.quaternion.setFromUnitVectors(X1, _d); m.visible = true; });

  // ======================= bins load test (S13-S14) =======================
  const binNodes = nodes.map((n, k) => ({ k, n, d: Math.hypot(n.fx - DIPC[0], n.fz - DIPC[1]) })).filter(o => (o.n.i + o.n.j) % 2 === 0 && o.n.i % 2 === 0).sort((a, b) => a.d - b.d).slice(0, 205);
  const binM = kit.mat(0x5d8a6a), lidM = kit.mat(0x3e6650);
  const bins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.27, 0.85, 10), binM, 205);
  const lids = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 10), lidM, 205);
  const wires = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0x2a2f35), 205);
  [bins, lids, wires].forEach(m => { m.castShadow = true; scene.add(m); m.frustumCulled = false; });
  const bricks = inst(scene, kit.mat(0xb5583a), binNodes.map(o => ({ p: [o.n.fx, 0.12, o.n.fz], s: [0.5, 0.24, 0.3] })), null, false);
  const gauge = new THREE.Group(); scene.add(gauge);
  { for (const a of [0, 2.1, 4.2]) kit.rod(gauge, [0, 1.5, 0], [Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6], 0.04, 0x3a3f47);
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 24), kit.mat(0xf4f1ea)); face.rotation.x = Math.PI / 2; face.position.set(0, 1.85, 0); gauge.add(face);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.05, 6, 24), kit.mat(0x3a3f47)); rim.position.set(0, 1.85, 0.06); gauge.add(rim);
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.28; kit.box(gauge, [0.03, 0.09, 0.02], 0x222222, [Math.cos(a) * 0.37, 1.85 + Math.sin(a) * 0.37 - 0.045, 0.07]); } }
  const needle = new THREE.Group(); needle.position.set(0, 1.85, 0.09); gauge.add(needle);
  kit.box(needle, [0.03, 0.36, 0.02], 0xe8402f, [0, 0, 0]);
  const plumb = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.02, 0xe8402f);

  // ======================= membrane (S15+) =======================
  const cells = [];
  nodes.forEach((n, k) => { const b = nodeIdx.get(key(n.i + 1, n.j)), c = nodeIdx.get(key(n.i + 1, n.j + 1)), d = nodeIdx.get(key(n.i, n.j + 1)); if (b != null && c != null && d != null) cells.push([k, b, c, d]); });
  const memD = c => Math.hypot(nodes[c[0]].fx + 2, nodes[c[0]].fz - 2);
  cells.sort((p, q) => memD(p) - memD(q));
  const memPos = new Float32Array(cells.length * 18);
  const memGeo = new THREE.BufferGeometry(); memGeo.setAttribute('position', new THREE.BufferAttribute(memPos, 3));
  const memMat = new THREE.MeshStandardMaterial({ color: 0xf6f1e6, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false, roughness: 0.7, emissive: 0xfff4de, emissiveIntensity: 0.12 });
  const membrane = new THREE.Mesh(memGeo, memMat); membrane.frustumCulled = false; membrane.renderOrder = 2; scene.add(membrane);
  const buildMembrane = () => {
    let o = 0;
    cells.forEach(c => { for (const idx of [0, 1, 2, 0, 2, 3]) { const k = c[idx]; memPos[o++] = NP[k * 3]; memPos[o++] = NP[k * 3 + 1] + 0.32; memPos[o++] = NP[k * 3 + 2]; } });
    memGeo.attributes.position.needsUpdate = true; memGeo.computeVertexNormals();
  };
  const indoor = [];
  for (let n = 0; n < 22; n++) indoor.push({ m: kit.person(scene, [0, 0, 0]), a: rP() * 6.28, r: 4 + rP() * 18, v: (rP() > 0.5 ? 1 : -1) * (0.05 + rP() * 0.05) });
  // restoration props (S17): heavy props under the shell + fresh laths
  const props = [];
  for (let n = 0; n < 16; n++) { const k = nodeAt(-10 + (n % 4) * 7, -8 + Math.floor(n / 4) * 6); props.push({ k, m: kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.12, 0xe8402f, { shadow: true }) }); }
  const freshSegs = segA.map((s, k) => ({ k, n: nodes[s[0]] })).filter(o => Math.hypot(o.n.fx + 2, o.n.fz + 3) < 7).map(o => o.k);

  // ======================= end Gus =======================
  const gusEnd = kit.pigeon(scene, 0.8);
  const GEND = V3(-6, 0, 47);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1); next.name = 'next';

  // ======================= HUD labels =======================
  const hud = [];
  const HUDL = (text, sy, a, b, opts = {}, fmax = 0.1) => {
    const n = text.length, frac = Math.min(fmax, 0.44 / (0.41 * n + 0.33));
    const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; s.name = text; hud.push({ s, sx: 0, sy, frac, a, b }); return s;
  };
  const RED_L = { color: '#ff4a2e', stroke: '#ffffff' }, GOLD = { color: '#ffd23a' };
  const LY = 0.66;
  HUDL('GARDEN SHOW', LY, 0.5, T1(0) + 0.05);
  HUDL('MANNHEIM 1975', LY, (wordIn(1, /^(1975|nineteen)/i) ?? T0(1) + 1.2) - 0.1, T1(1) + 0.05);
  HUDL('PLAN A', LY, T0(2) + 0.9, T1(2) + 0.05);
  HUDL('BORING BOX', LY, (wordIn(3, /^warehouse/i) ?? T0(3) + 1.6) - 0.1, T1(3) + 0.05, RED_L);
  HUDL('UPSIDE DOWN', LY, (wordIn(4, /^upside/i) ?? T0(4) + 2.0) - 0.1, T1(4) + 0.05);
  HUDL('PURE TENSION', LY, (wordIn(5, /^tension/i) ?? T0(5) + 2.0) - 0.4, T1(5) + 0.05);
  HUDL('COMPRESSION', LY, (wordIn(6, /^compression/i) ?? T0(6) + 2.5) - 0.3, T1(6) + 0.05, { color: '#ff8a4a' });
  HUDL('5 CM', LY, (wordIn(7, /^five/i) ?? T0(7) + 2.8) - 0.05, T1(7) + 0.05, GOLD);
  HUDL('50 CM GRID', LY, (wordIn(8, /^(50|fifty)/i) ?? T0(8) + 2.8) - 0.05, T1(8) + 0.05, GOLD);
  HUDL('PUSH FROM BELOW', LY, (wordIn(9, /^push/i) ?? T0(9) + 3.2) - 0.1, T1(9) + 0.05);
  HUDL('DIAMONDS', LY, (wordIn(10, /^diamond/i) ?? T0(10) + 2.0) - 0.1, T1(10) + 0.05, { color: '#ff8a4a' });
  HUDL('LOCKED', LY, (wordIn(11, /^stiff/i) ?? T0(11) + 2.4) - 0.2, T1(11) + 0.05);
  HUDL('205 BINS', LY, (wordIn(13, /^(205|two)/i) ?? T0(13) + 2.6) - 0.05, T1(13) + 0.05, GOLD);
  HUDL('78 MM', LY, (wordIn(14, /^(78|seventy)/i) ?? T0(14) + 2.2) - 0.05, T1(14) + 0.05, GOLD);
  HUDL('DAYLIGHT', LY, (wordIn(15, /^daylight/i) ?? T0(15) + 2.0) - 0.1, T1(15) + 0.05);
  HUDL('72 KM', 0.74, (wordIn(16, /^(72|seventy)/i) ?? T0(16) + 0.6) - 0.05, T1(16) + 0.05, GOLD, 0.075);
  HUDL('7,400 M²', 0.38, (wordIn(16, /^(7|seven)/i) ?? T0(16) + 2.6) - 0.05, T1(16) + 0.05, GOLD, 0.075);
  HUDL('BEING RESTORED', LY, (wordIn(17, /^restored/i) ?? T0(17) + 2.6) - 0.3, T1(17) + 0.05);
  HUDL('MULTIHALLE', 0.72, T0(18) + 0.4, T0(19), {}, 0.09);
  HUDL('Mannheim · Germany', 0.42, T0(18) + 0.9, T0(19), {}, 0.06);

  // ======================= timeline =======================
  const tLay0 = T0(8) + 0.2, tLay1 = T1(8) - 0.3;
  const tLift0 = (wordIn(9, /^scaffold/i) ?? T0(9) + 1.6) + 0.3, tLift1 = T0(10);
  const lockT = (wordIn(11, /^tighten/i) ?? T0(11) + 0.9);
  const vt0 = T0(12);
  on(t => {
    setGolden(prog(t, T0(18) + 0.1, 1.8));
    // ---- naive box
    box.visible = inS(t, 2, 3);
    if (box.visible) { const k = prog(t, T0(2) + 0.25, 0.55, ease.in); box.position.y = 70 * (1 - k); box.scale.y = 1; }
    boxPeople.forEach((p, n) => { p.visible = inS(t, 2, 3); p.rotation.z = inS(t, 3) ? Math.sin(t * 3 + n) * 0.08 : 0; p.position.y = 0; });
    setWilt(inS(t, 3) ? prog(t, T0(3) + 0.8, 1.6) : 0);
    // ---- chain net
    const netOn = inS(t, 4, 6);
    linkMesh.visible = netOn; posts.forEach(p => (p.visible = inS(t, 4, 5) || (inS(t, 6) && t < T0(6) + 0.4)));
    if (netOn) {
      const drop = inS(t, 4) ? prog(t, T0(4) + 0.4, 0.7, ease.in) : 1;
      const sag = inS(t, 4) ? (t < T0(4) + 1.1 ? 0 : ease.back(clamp((t - T0(4) - 1.1) / 1.0))) : 1;
      const sway = inS(t, 4) ? 0.8 * prog(t, T0(4) + 1.6, 0.3) : inS(t, 5) ? 0.8 * (1 - prog(t, T0(5), D(5))) : 0;
      const flip = inS(t, 6) ? prog(t, T0(6) + 0.35, 1.6) : 0;
      setNet(drop, sag, sway, t, flip);
    }
    const tA = inS(t, 5) ? prog(t, T0(5) + 0.9, 0.4, ease.back) : 0, cA = inS(t, 6) ? prog(t, T0(6) + 2.0, 0.4, ease.back) : 0;
    if (netOn) setArrows(Math.max(tA, cA), inS(t, 6) ? 1 : 0); else arrows.forEach(p => p.forEach(m => (m.visible = false)));
    // ---- lath stack
    stack.visible = inS(t, 7, 8);
    { const k = inS(t, 7) ? prog(t, T0(7) + 1.2, 1.4, ease.out) : inS(t, 8) ? 1 : 0; slideLath.position.set(k * 6, 0.45 + 8 * 0.16, 0.2); }
    stackDim.forEach(m => (m.visible = false));
    // ---- grid state
    let hk = 0, shK = 0, lay = 0, dip = 0;
    if (t < T0(8)) lay = -1;
    else if (t < tLay1 + 0.01) lay = prog(t, tLay0, tLay1 - tLay0, ease.linear);
    else lay = 1;
    if (t >= tLift0) { const k1 = prog(t, tLift0, tLift1 - tLift0 + 0.1, ease.inOut); hk = 0.5 * k1; shK = 0.3 * k1; }
    if (t >= T0(10)) { const k2 = prog(t, T0(10) + 0.1, D(10) - 0.3, ease.inOut); hk = 0.5 + 0.5 * k2; shK = 0.3 + 0.7 * k2; }
    if (inS(t, 14)) dip = 0.55 * prog(t, T0(14) + 0.6, 1.4, ease.out);
    const gridOn = t >= T0(8);
    lathA.visible = lathB.visible = gridOn;
    if (gridOn) setGrid(hk, shK, Math.max(0, lay), dip);
    cellMesh.visible = (inS(t, 8) && t > T0(8) + 2.4) || inS(t, 10);
    if (cellMesh.visible) setCells();
    // ---- towers + forklifts
    const towOn = t >= tLift0 - 1.4 && t < T1(11) + 0.2;
    const lower = inS(t, 11) ? prog(t, lockT + 1.0, 1.2, ease.in) : 0;
    towers.forEach((tw, n) => {
      tw.g.visible = tw.fl.visible = towOn;
      if (!towOn) return;
      const p = NPv(tw.k), top = Math.max(0.4, (p.y - 0.15) * (1 - lower));
      tw.g.position.set(p.x, 0, p.z);
      tw.post.forEach(m => { m.scale.y = top; });
      tw.rings.forEach(r => (r.visible = r.position.y < top - 0.2));
      tw.pad.position.y = top - 0.25;
      const drive = t < tLift0 ? prog(t, tLift0 - 1.4, 1.3, ease.out) : 1, away = inS(t, 11) ? prog(t, lockT + 1.6, 1.2, ease.in) : 0;
      const off = 9 * (1 - drive) + 12 * away;
      tw.fl.position.set(p.x + Math.cos(tw.ang) * (2.6 + off), 0, p.z + Math.sin(tw.ang) * (2.6 + off)); tw.fl.rotation.y = -tw.ang + Math.PI;
    });
    // ---- workers: bolting the flat grid (S8), around the towers (S9-S11), restoration (S17)
    workers.forEach((w, n) => {
      w.visible = inS(t, 8, 11) || inS(t, 17);
      if (!w.visible) return;
      if (inS(t, 17)) { const a = n * 0.45 + t * 0.05; w.position.set(-2 + Math.cos(a) * (3 + n % 4 * 2), 0, -3 + Math.sin(a) * (3 + n % 4 * 2)); w.rotation.set(0, a, 0); return; }
      const k = nodeAt(-6 + (n % 5) * 3.2, 20 + Math.floor(n / 5) * 3.5), p = NPv(k);
      const kneel = inS(t, 8) ? 0.25 + 0.1 * Math.abs(Math.sin(t * 6 + n)) : 0;
      w.position.set(p.x + 0.4, inS(t, 8) ? 0.14 : 0, p.z + 0.4); w.rotation.set(kneel, n, 0);
      if (!inS(t, 8)) w.position.set(p.x + 0.6, 0, p.z + 0.6);
    });
    // ---- bolt flashes (S11)
    flashes.forEach((f, n) => {
      const ft = lockT - 0.1 + n * 0.04 + f.ph * 0.6, k = (t - ft) / 0.35;
      f.m.visible = inS(t, 11) && k > 0 && k < 1;
      if (!f.m.visible) return;
      const nk = nodeAt(-8 + (n % 8) * 2.2, 14 + Math.floor(n / 8) * 2.0), p = NPv(nk);
      f.m.position.set(p.x, p.y + LT * 1.5, p.z); f.m.scale.setScalar(Math.sin(k * Math.PI) * 1.4); f.m.rotation.y = t * 8;
    });
    // ---- gag
    const g12 = inS(t, 12);
    gus.visible = g12; vaultSeg.forEach(m => (m.visible = g12));
    if (g12) {
      const u = t - vt0, run = 1.2, up = 1.0, hold = 0.35, down = 1.25;
      let pts, gp;
      const PH0 = Math.PI - 0.3;
      if (u < run) {                                   // run in carrying the lath, tip forward; the tip reaches VB at plant time
        const k = u / run, gz = VB.z + VL * Math.cos(0.3) + 3.4 * (1 - k);
        pts = []; for (let i = 0; i <= NVS; i++) { const f = i / NVS; pts.push(V3(VB.x, lerp(0.7, 0.05 + 0.6 * (1 - k), f), lerp(gz - 0.3, gz - 0.3 - VL * 0.98, f))); }
        gp = V3(VB.x, Math.abs(Math.sin(u * 14)) * 0.12, gz);
        gus.rotation.set(0, Math.PI / 2, 0); gus.userData.flap(t, false);
      } else {
        let phi, kap;
        const u2 = u - run;
        if (u2 < up) { const k = ease.inOut(u2 / up); phi = lerp(PH0, 1.45, k); kap = lerp(0, 0.1, k); }
        else if (u2 < up + hold) { phi = 1.45; kap = 0.1 + 0.03 * Math.sin((u2 - up) * 12); }
        else { const k = ease.inOut(clamp((u2 - up - hold) / down)); phi = 1.45; kap = lerp(0.1, Math.PI * 0.95 / VL, k); }
        const P = lathPts(phi, kap); pts = P;
        const tip = P[NVS];
        gp = V3(tip.x - 0.1, Math.max(0, tip.y - 1.15), tip.z);
        gus.rotation.set(0, Math.PI / 2 + (u2 > up + hold ? 0.6 * prog(u2, up + hold + down - 0.2, 0.5) : 0), 0);
        gus.userData.flap(t, false);
      }
      setLath(pts); gus.position.copy(gp);
    }
    // ---- bins
    const binsOn = inS(t, 13, 14);
    bins.visible = lids.visible = wires.visible = bricks.visible = gauge.visible = plumb.visible = binsOn;
    if (binsOn) {
      binNodes.forEach((o, n) => {
        const p = NPv(o.k), pop = inS(t, 13) ? prog(t, T0(13) + 1.0 + (o.d / 16) * 1.0, 0.35, ease.back) : 1;
        const hang = inS(t, 13) ? prog(t, T0(13) + 2.4 + (o.d / 16) * 0.6, 0.5, ease.out) : 1;
        const swing = Math.sin(t * 3 + n) * 0.06 * hang;
        const bottom = 0.24 + hang * 0.35 - (inS(t, 14) ? (NP[o.k * 3 + 1] - (o.n.h + 0.07)) * -1 : 0) * 0;
        const by = 0.24 + hang * 0.3 + (p.y - (o.n.h + 0.07));
        _o.position.set(p.x + swing, by + 0.425, p.z); _o.rotation.set(0, 0, 0); _o.scale.setScalar(Math.max(0.001, pop)); _o.updateMatrix(); bins.setMatrixAt(n, _o.matrix);
        _o.position.y = by + 0.88; _o.updateMatrix(); lids.setMatrixAt(n, _o.matrix);
        const wl = Math.max(0.001, (p.y - by - 0.9)) * clamp(pop * 1.2 - 0.2), wTop = p.y;
        _o.position.set(p.x + swing * 0.5, wTop - wl / 2, p.z); _o.scale.set(0.035, wl, 0.035); _o.updateMatrix(); wires.setMatrixAt(n, _o.matrix);
        void bottom;
      });
      bins.instanceMatrix.needsUpdate = lids.instanceMatrix.needsUpdate = wires.instanceMatrix.needsUpdate = true;
      bricks.visible = inS(t, 13) && t < T0(13) + 3.0;
      const G = V3(DIPC[0] + 3.5, 0, DIPC[1] + 9);
      gauge.position.copy(G); gauge.rotation.y = 0.35;
      needle.rotation.z = -0.4 + (inS(t, 14) ? -1.4 * prog(t, T0(14) + 0.6, 1.4, ease.out) + Math.sin(t * 30) * 0.03 * prog(t, T0(14) + 0.6, 0.3) : Math.sin(t * 20) * 0.02);
      const pk = nodeAt(G.x - 0.3, G.z), pp = NPv(pk);
      plumb.position.set(G.x - 0.25, 2.3, G.z); plumb.scale.y = Math.max(0.01, pp.y - 2.3);
    }
    // ---- membrane
    const memOn = t >= T0(15);
    membrane.visible = memOn;
    if (memOn) {
      if (memGeo.userData.built !== true) { buildMembrane(); memGeo.userData.built = true; }
      const k = inS(t, 15) ? prog(t, T0(15) + 0.3, D(15) - 0.6, ease.inOut) : 1;
      memGeo.setDrawRange(0, Math.floor(cells.length * k) * 6);
    }
    indoor.forEach((p, n) => {
      p.m.visible = inS(t, 13, 15);
      const a = p.a + t * p.v, walkIn = inS(t, 15) ? 1 : 0;
      p.m.position.set(Math.cos(a) * p.r, 0, Math.sin(a) * p.r * 0.8 + walkIn * 0);
      if (inS(t, 13, 14)) p.m.visible = n < 6;
      if (inS(t, 13, 14)) p.m.position.set(14 + n * 1.8, 0, 16 + (n % 2) * 2);
    });
    // ---- restoration
    const s17 = inS(t, 17);
    props.forEach(p => { p.m.visible = s17; if (s17) { const q = NPv(p.k); p.m.position.set(q.x, 0, q.z); p.m.scale.y = Math.max(0.01, q.y - 0.05); } });
    const wantFresh = s17;
    if (lathA.userData.fresh !== wantFresh) { lathA.userData.fresh = wantFresh; freshSegs.forEach(k => lathA.setColorAt(k, wantFresh ? freshC : baseA)); lathA.instanceColor.needsUpdate = true; }
    // ---- end Gus
    gusEnd.visible = t >= T0(19) - 0.05;
    if (gusEnd.visible) { gusEnd.position.copy(GEND); const bob = (t * 1.7) % 1; gusEnd.position.y = 0.04 + (bob < 0.15 ? Math.sin(bob / 0.15 * Math.PI) * 0.08 : 0); gusEnd.userData.flap(t, false); }
  });

  // ======================= camera =======================
  const dir = withFollow(new Director(camera));
  // S0 hook: fast low skim over the flowerbeds toward the empty lawn
  dir.follow(0, (t, u) => {
    const z = lerp(238, 78, ease.linear(u)), x = 3.2 + Math.sin(t * 1.7) * 1.2;
    return { pos: [x, 1.3 + u * 1.6 + Math.sin(t * 5) * 0.08, z], look: [x * 0.4 - 1, 0.9 + u * 2.2, z - 22] };
  });
  // S1 rise over the park: lake, tents, city
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(92, 182, k), lerp(4, 26, k), lerp(52, 36, k)], look: [lerp(140, 168, k), lerp(4, 0, k), lerp(105, 150, k)] }; });
  // S2-S3 box slams down; orbit close past the frowning visitors
  dir.follow(T0(2), (t, u) => {
    const k = clamp((t - T0(2)) / (T1(3) - T0(2)));
    if (t < T0(3)) { const q = ease.cruise((t - T0(2)) / D(2)); return { pos: [lerp(-40, -20, q), lerp(1.4, 3.6, q), lerp(66, 46, q)], look: [lerp(-12, 0, q), lerp(5, 6, q), lerp(20, 10, q)] }; }
    const q = ease.cruise((t - T0(3)) / (T1(3) - T0(3)));
    return { pos: [lerp(-26, 30, q), 3.2, 22.5], look: [lerp(-14, 42, q), 4, lerp(30, 34, q)] };
  });
  // S4 under the frame: the chain net drops and sags
  dir.follow(T0(4), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(30, 22, k), lerp(3, 5, k), lerp(-58, -48, k)], look: [lerp(0, 4, k), lerp(20, 14, k), lerp(-10, -4, k)] }; });
  // S5-S6 close on the swaying links, then pull back as it flips over
  dir.follow(T0(5), (t, u) => {
    const k = clamp((t - T0(5)) / (T1(6) - T0(5)));
    if (t < T0(6)) { const q = ease.cruise((t - T0(5)) / D(5)); return { pos: [lerp(14, 8, q), lerp(4, 6, q), lerp(-16, -10, q)], look: [lerp(5, 2, q), lerp(10, 9, q), lerp(-2, 1, q)] }; }
    const q = ease.cruise((t - T0(6)) / (T1(6) - T0(6)));
    return { pos: [lerp(8, 50, q), lerp(6, 26, q), lerp(-10, 62, q)], look: [lerp(2, 0, q), lerp(9, 8, q), lerp(1, 0, q)] };
  });
  // S7 dolly along the lath stack; one lath slides out
  dir.follow(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: [STK.x + lerp(-9.5, -1.5, k), lerp(1.5, 2.5, k), STK.z + lerp(0.6, 3.8, k)], look: [STK.x + lerp(-4.4, 3.5, k), 1.2, STK.z] }; });
  // S8 low glide over the flat grid being laid, workers bolting
  dir.follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-22, 6, k), lerp(3.2, 4.5, k), lerp(36, 30, k)], look: [lerp(-12, 10, k), 0, lerp(24, 18, k)] }; });
  // S9 towers on forklifts push it up; low orbit
  dir.add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 46, radius2: 38, height: 4, height2: 10, a0: 0.15, a1: 1.45, lookY: 6 }, push: 0, drift: 0 });
  // S10 close on the highlighted cells as squares shear into diamonds
  dir.follow(T0(10), (t, u) => { const k = ease.cruise(u); const c = nodes[nodeAt(-4, 22)]; return { pos: [c.fx + lerp(-8, 6, k), lerp(9, 14, k), c.fz + lerp(16, 13, k)], look: [c.fx, c.h * lerp(0.6, 1, k), c.fz] }; });
  // S11 close on the joints, bolts flash, towers drop away
  dir.follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-14, 4, k), lerp(14, 17, k), lerp(32, 30, k)], look: [lerp(-6, 2, k), 11, lerp(16, 15, k)] }; });
  // S12 gag side-on
  dir.follow(T0(12), (t, u) => ({ pos: [VB.x + lerp(7.6, 6.8, u), lerp(1.8, 2.2, u), lerp(gus.position.z, VB.z, 0.3) + 0.6], look: [VB.x, lerp(1.9, 2.2, u) + gus.position.y * 0.3, lerp(gus.position.z, VB.z, 0.3)] }));
  // S13-S14 inside: bins swing up on wires, then close on the gauge
  dir.follow(T0(13), (t, u) => {
    if (t < T0(14)) { const q = ease.cruise((t - T0(13)) / D(13)); return { pos: [lerp(22, 18, q), lerp(2.2, 4.5, q), lerp(20, 14, q)], look: [DIPC[0], lerp(3, 9, q), DIPC[1]] }; }
    const q = ease.cruise((t - T0(14)) / (T1(14) - T0(14))), G = V3(DIPC[0] + 3.5, 0, DIPC[1] + 9);
    return { pos: [G.x + lerp(1.6, 0.9, q), lerp(2.2, 2.0, q), G.z + lerp(3.4, 2.6, q)], look: [G.x - 1.2, lerp(2.3, 4.5, q), G.z - 4] };
  });
  // S15 inside looking up as the skin sweeps over
  dir.follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-20, 10, k), lerp(3, 4, k), lerp(8, -4, k)], look: [lerp(-4, 22, k), 14, lerp(-6, -8, k)] }; });
  // S16 aerial orbit over the whole roof
  dir.add({ t0: T0(16), orbit: { center: [-14, 0, 6], radius: 120, radius2: 100, height: 95, height2: 70, a0: 2.4, a1: 1.6, lookY: 0 }, push: 0, drift: 0 });
  // S17 inside: props + fresh laths, hard hats
  dir.follow(T0(17), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(10, -10, k), lerp(4, 6, k), lerp(10, 9, k)], look: [lerp(0, -4, k), 12, -4] }; });
  // S18 golden hero orbit
  dir.add({ t0: T0(18), orbit: { center: [-16, 0, 4], radius: 120, radius2: 92, height: 20, height2: 38, a0: 0.55, a1: -0.35, lookY: 8 }, push: 0, drift: 0 });
  // S19 Gus on the lawn in front of the hall, camera glides alongside
  dir.follow(T0(19), (t, u) => {
    const F = 0.86, a = lerp(1.15, 2.1, u), d = lerp(9.3, 8.9, u) * F, c = GEND.clone().add(V3(0, 0.6, 0));
    const pos = V3(c.x + Math.cos(a) * d, c.y + 1.8 * F, c.z + Math.sin(a) * d);
    const look = c.clone().add(V3(0, 1.9 * F + 0.2, 0));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  dir.punch([0.5, wordIn(1, /^(1975|nineteen)/i), T0(2) + 0.8, wordIn(3, /^warehouse/i), wordIn(4, /^upside/i), wordIn(5, /^tension/i), wordIn(6, /^compression/i), wordIn(7, /^five/i), wordIn(8, /^(50|fifty)/i), wordIn(9, /^push/i), wordIn(10, /^diamond/i), wordIn(11, /^stiff/i), wordIn(12, /^bends/i), wordIn(13, /^(205|two)/i), wordIn(14, /^(78|seventy)/i), wordIn(15, /^daylight/i), wordIn(16, /^(72|seventy)/i), T0(18) + 0.4]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // post: sun follows camera, HUD overlays, bubbles, Gus faces the camera
  const fwd = new THREE.Vector3(), _h = new THREE.Vector3();
  dir.post.push((t, cam) => {
    cam.getWorldDirection(fwd);
    const tg = cam.position.clone().addScaledVector(fwd, 40), g = prog(t, T0(18) + 0.1, 1.8);
    sun.target.position.copy(tg); sun.position.copy(tg).add(V3(120 + 100 * g, 200 - 130 * g, 140));
    hud.forEach(h => placeHud(h.s, cam, h.sx, h.sy, h.frac, t >= h.a && t < h.b ? prog(t, h.a, 0.4, ease.back) : 0));
    if (gusEnd.visible) { const toCam = cam.position.clone().sub(gusEnd.position); gusEnd.rotation.set(0, Math.atan2(-toCam.z, toCam.x) + 0.38 + Math.sin(t * 1.5) * 0.06, 0); }
    if (inS(t, 3) && t > T0(3) + 0.5) placeHud(meh, cam, 0.15, -0.5, 0.085, prog(t, T0(3) + 0.5, 0.35, ease.back)); else meh.visible = false;
    const bT = vt0 + 1.2 + 1.0 + 0.35 + 0.6;
    if (inS(t, 12) && t > bT) placeHud(vBub, cam, 0.1, 0.55, 0.075, prog(t, bT, 0.35, ease.back)); else vBub.visible = false;
    if (t >= T0(19) + 0.35) {
      _h.set(0.75 * 0.8, 1.2 * 0.8, 0).add(gusEnd.position).project(cam);
      placeHud(next, cam, _h.x * 0.5625 + 0.12, -0.41, 0.09, prog(t, T0(19) + 0.35, 0.4, ease.back));
    } else next.visible = false;
  });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const update = t => updaters.forEach(f => f(t));
  if (DEBUG) {
    const ASPECT = 9 / 16, realFov = f => THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f / 2)) / ASPECT));
    for (let t = T0(19); t < END; t += 0.1) {
      update(t); dir.apply(t);
      if (Math.abs(t - T0(19) - 0.1) < 0.05 || t + 0.1 >= END) {
        const lf = camera.fov; camera.fov = realFov(lf); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
        gusEnd.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(gusEnd); const c = [];
        for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) c.push(V3(x, y, z).project(camera));
        const w = (Math.max(...c.map(v => v.x)) - Math.min(...c.map(v => v.x))) / 2, yt = (1 - Math.max(...c.map(v => v.y))) / 2, yb = (1 - Math.min(...c.map(v => v.y))) / 2;
        console.error(`GUS t=${t.toFixed(1)} width ${(w * 100).toFixed(1)}% y ${(yt * 100).toFixed(0)}-${(yb * 100).toFixed(0)}% centre ${((yt + yb) * 50).toFixed(0)}%`);
        camera.fov = lf; camera.updateProjectionMatrix();
      }
    }
    checkLabels(scene, camera, update, dir, 0, END, 0.2);
    console.error(`NODES ${nodes.length} segA ${segA.length} segB ${segB.length} chain ${cn.length} links ${cseg.length * LINKS} cells ${cells.length}`);
  }

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(2) + 0.8, type: 'thud' }, { t: T0(4) + 1.1, type: 'thud' }, { t: lockT, type: 'ding' }, { t: vt0 + 2.2, type: 'pop' }, { t: T0(14) + 0.6, type: 'thud' }, { t: T0(18) + 0.4, type: 'ding' }, { t: T0(19) + 0.35, type: 'pop' });
  return { director: dir, update, sfx };
}
