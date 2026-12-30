// Little Island (Hudson River, New York): a park on 132 concrete tulip pots among the old pier's stumps.
// One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, waterTex, windowTex, concreteTex, woodTex, uvBox, meshBox, instBoxes, withFollow, placeHud, headPivot,
  POT_D, potW, petalGeo, fish, boat } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const smooth = k => k * k * (3 - 2 * k);

  // ---------------- materials ----------------
  const wTex = waterTex(2); wTex.repeat.set(520, 520);
  const waterMat = new THREE.MeshStandardMaterial({ map: wTex, roughness: 0.3, metalness: 0.1, transparent: true, opacity: 0.78 });
  const conTex = concreteTex(4, 222); const potMat = new THREE.MeshStandardMaterial({ map: conTex, color: 0xf1ece2, roughness: 0.85, side: THREE.DoubleSide });
  const colMat = new THREE.MeshStandardMaterial({ map: conTex, color: 0xd8d2c8, roughness: 0.9 });
  const stumpMat = new THREE.MeshStandardMaterial({ map: woodTex(6), roughness: 1 });
  const winMats = [windowTex([200, 190, 176], 3), windowTex([176, 182, 190], 5), windowTex([214, 204, 186], 8), windowTex([150, 160, 172], 9)]
    .map(tx => new THREE.MeshStandardMaterial({ map: tx, roughness: 0.8 }));

  // ---------------- park layout ----------------
  const A = 9, HALF = A / 2;
  const cand = [];
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 5; j++) {
    const x = i * A, z = (j + 0.5) * A;
    const m = Math.pow(Math.abs(x - 2) / 58, 2.3) + Math.pow(Math.abs(z + 0.04 * x) / 54, 2.3) + 0.04 * Math.sin(x * 0.2 + z * 0.13);
    cand.push({ i, j, x, z, m });
  }
  cand.sort((a, b) => a.m - b.m || a.x - b.x);
  const pots = cand.slice(0, 132);
  const N = pots.length;
  const cellKey = (i, j) => i + ',' + j, cells = new Map();
  pots.forEach((p, n) => { p.n = n; cells.set(cellKey(p.i, p.j), p); });
  const cellAt = (x, z) => cells.get(cellKey(Math.round(x / A), Math.round(z / A - 0.5)));
  const AX = 44, AZ = -26;                                       // amphitheatre centre (stage toward the river, +x)
  const LX = 44, LZ = 42;                                        // lifted south-west corner
  function Hf(x, z) {
    let h = 7.2 + 1.8 * Math.sin(x / 16 + 0.6) * Math.cos(z / 18 - 0.4) + 0.9 * Math.sin((x + z) / 11);
    h += 12.5 * Math.exp(-((x - LX) ** 2 + (z - LZ) ** 2) / (2 * 21 * 21));
    const r = Math.hypot(x - AX, z - AZ), bowl = 4.9 + Math.max(0, r - 5) * 0.5, wA = Math.exp(-Math.pow(r / 24, 4));
    h = lerp(h, Math.min(h, bowl), wA);
    return clamp(h, 4.6, 18.9);
  }
  const grad = (x, z) => [(Hf(x + 0.5, z) - Hf(x - 0.5, z)), (Hf(x, z + 0.5) - Hf(x, z - 0.5))];
  pots.forEach(p => { p.H = Hf(p.x, p.z); p.g = grad(p.x, p.z); });
  const hiPot = pots.reduce((a, b) => (b.H > a.H ? b : a)), loPot = pots.reduce((a, b) => (b.H < a.H ? b : a));
  console.error(`little-island: ${N} pots, H ${loPot.H.toFixed(1)}..${hiPot.H.toFixed(1)} m`);
  const xs = pots.map(p => p.x), zs = pots.map(p => p.z);
  const PX0 = Math.min(...xs) - HALF, PX1 = Math.max(...xs) + HALF, PZ0 = Math.min(...zs) - HALF, PZ1 = Math.max(...zs) + HALF;
  // perimeter edges [x0,z0,x1,z1, nx,nz]
  const edges = [];
  pots.forEach(p => {
    for (const [di, dj, nx, nz] of [[1, 0, 1, 0], [-1, 0, -1, 0], [0, 1, 0, 1], [0, -1, 0, -1]]) {
      if (cells.has(cellKey(p.i + di, p.j + dj))) continue;
      const cx = p.x + nx * HALF, cz = p.z + nz * HALF;
      edges.push([cx - Math.abs(nz) * HALF, cz - Math.abs(nx) * HALF, cx + Math.abs(nz) * HALF, cz + Math.abs(nx) * HALF, nx, nz, p]);
    }
  });
  // special pots
  const south = pots.filter(p => !cells.has(cellKey(p.i, p.j + 1)));
  const heroPot = south.filter(p => p.x <= 0).sort((a, b) => b.z - a.z || b.x - a.x)[0];
  const liftPot = south.filter(p => p.x >= 9 && p.x <= 27).sort((a, b) => b.z - a.z)[0];
  const gusPot = south.filter(p => p.x < -10).sort((a, b) => a.H - b.H)[0];

  // ---------------- river, riverbed, shore, city ----------------
  const water = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), waterMat); water.rotation.x = -Math.PI / 2; water.receiveShadow = true; scene.add(water);
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), kit.mat(0x3d4a3c)); bed.rotation.x = -Math.PI / 2; bed.position.y = -6; scene.add(bed);
  const SHORE = -150, SY = 2.6;
  kit.box(scene, [8, SY + 6, 3000], 0x9a958c, [SHORE - 4, -6, 0]);                           // bulkhead
  const land = new THREE.Mesh(new THREE.PlaneGeometry(1400, 3000), kit.mat(0xb9b2a4)); land.rotation.x = -Math.PI / 2; land.position.set(SHORE - 700, SY, 0); land.receiveShadow = true; scene.add(land);
  kit.box(scene, [22, 0.15, 3000], 0x8fbf6a, [SHORE - 19, SY, 0]);                           // esplanade lawn
  kit.box(scene, [26, 0.1, 3000], 0x5d6168, [SHORE - 46, SY, 0]);                            // highway
  for (let z = -1400; z < 1400; z += 9) kit.box(scene, [0.3, 0.12, 3], 0xf2efe6, [SHORE - 46, SY + 0.05, z]);
  const occB = [];                                                                         // [x0,y0,z0,x1,y1,z1] camera no-go boxes
  occB.push([-3000, -20, -3000, SHORE, SY + 1.2, 3000]);
  const rT = rng(31);
  for (let z = -900; z < 900; z += 11) kit.tree(scene, [SHORE - 12 - rT() * 10, SY, z + rT() * 4], 1.4 + rT() * 0.8);
  const cars = [];
  for (let n = 0; n < 60; n++) { const dirc = n % 2 ? 1 : -1; const c = kit.car(scene, [SHORE - 46 + dirc * 5, SY, 0], style.PALETTE.cars[n % 7], dirc > 0 ? -Math.PI / 2 : Math.PI / 2); cars.push({ c, d: dirc, z0: n * 47, v: 13 + (n % 5) }); }
  on(t => cars.forEach(o => { o.c.position.z = -900 + (((o.z0 + o.d * o.v * t) % 1800) + 1800) % 1800; }));
  const rC = rng(77);
  for (let x = SHORE - 70; x > -620; x -= 26) for (let z = -620; z < 620; z += 26) {
    if (rC() > 0.88) continue;
    const far = (SHORE - 70 - x) / 450, tall = rC() < 0.05 + far * 0.08;
    const w = 14 + rC() * 8, d = 14 + rC() * 8, h = tall ? 120 + rC() * 170 : 16 + Math.pow(rC(), 2) * (50 + far * 90);
    const b = meshBox(scene, uvBox(w, h, d, 6, 7), winMats[Math.floor(rC() * 4)], [x - 13, h / 2 + SY, z + 13], false);
    if (rC() < 0.3) kit.box(scene, [w * 0.5, 3, d * 0.5], 0x9a9ea4, [x - 13, h + SY, z + 13]);
  }
  // far shore across the river
  kit.box(scene, [600, 4, 3000], 0xa9b0a0, [1500, -1, 0]);
  kit.city(scene, [1250, -900, 1500, 900], { seed: 9, minH: 8, maxH: 60, cell: 40, fill: 0.6 });

  // ---------------- old stumps ----------------
  const columnsXZ = pots.map(p => [p.x, p.z]);
  const rimPiles = [];
  edges.forEach(e => { for (const f of [0.2, 0.5, 0.8]) rimPiles.push([lerp(e[0], e[2], f) + e[4] * 1.4, lerp(e[1], e[3], f) + e[5] * 1.4]); });
  const LANE = 14, GUS0 = V3(6, 1.45, 79);
  const segD = (x, z, x0, z0, x1, z1) => { const dx = x1 - x0, dz = z1 - z0, k = clamp(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - x0 - k * dx, z - z0 - k * dz); };
  const nearCol = (x, z, r) => columnsXZ.some(([cx, cz]) => Math.abs(x - cx) < r && Math.abs(z - cz) < r) || rimPiles.some(([cx, cz]) => Math.abs(x - cx) < 1 && Math.abs(z - cz) < 1);
  const rS = rng(54), stumps = [];
  const addField = (x0, x1, z0, z1, keep) => {
    for (let x = x0; x <= x1; x += 3.1) for (let z = z0; z <= z1; z += 3.6) {
      if (rS() > keep) continue;
      const sx = x + (rS() - 0.5) * 0.6, sz = z + (rS() - 0.5) * 0.6;
      if (nearCol(sx, sz, 1.7)) continue;
      if (Math.abs(sx - LANE) < 3.0 && sz > 30) continue;
      if (segD(sx, sz, 28, 62, 14, 52) < 2.2) continue;
      if (segD(sx, sz, GUS0.x - 1.5, GUS0.z + 5.6, GUS0.x + 1.2, GUS0.z + 4.6) < 2.0) continue;
      if (Math.hypot(sx - GUS0.x, sz - GUS0.z) < 4.2) continue;
      stumps.push({ x: sx, z: sz, h: 0.5 + Math.pow(rS(), 1.2) * 2.8, r: 0.22 + rS() * 0.14, tx: (rS() - 0.5) * 0.12, tz: (rS() - 0.5) * 0.12, c: new THREE.Color().setHSL(0.07, 0.25, 0.22 + rS() * 0.16) });
    }
  };
  // a corridor of tall old piles lining the hook lane
  for (let z = 34; z < 162; z += 2.4) for (const sd of [-1, 1]) {
    const x = LANE + sd * (1.85 + rS() * 0.5);
    if (rS() < 0.15) continue;
    if (segD(x, z, 28, 62, 13, 51) < 2.2) continue;
    stumps.push({ x, z: z + (rS() - 0.5) * 0.8, h: 1.6 + rS() * 2.2, r: 0.26 + rS() * 0.12, tx: (rS() - 0.5) * 0.14, tz: (rS() - 0.5) * 0.14, c: new THREE.Color().setHSL(0.07, 0.25, 0.2 + rS() * 0.16) });
  }
  addField(-62, 66, -78, 158, 0.6);
  addField(-60, 40, -240, -118, 0.55);
  // the gag stump and its neighbours
  stumps.push({ x: GUS0.x, z: GUS0.z, h: GUS0.y, r: 0.42, tx: 0, tz: 0, c: new THREE.Color(0x5a4532) });
  const MOLE = [V3(GUS0.x + 2.6, 0, GUS0.z - 1.2), V3(GUS0.x - 2.7, 0, GUS0.z - 0.4), V3(GUS0.x + 0.6, 0, GUS0.z - 3.0)];
  for (const m of MOLE) for (const [dx, dz] of [[0.9, 0.5], [-0.7, 0.8]]) stumps.push({ x: m.x + dx, z: m.z + dz, h: 0.7 + Math.abs(dx) * 0.5, r: 0.25, tx: 0.05, tz: -0.04, c: new THREE.Color(0x4e3c2c) });
  const stumpGeo = new THREE.CylinderGeometry(1, 1.1, 1, 7); stumpGeo.translate(0, 0.5, 0);
  const stumpIM = new THREE.InstancedMesh(stumpGeo, stumpMat, stumps.length);
  { const o = new THREE.Object3D(); stumps.forEach((s, i) => { o.position.set(s.x, -6, s.z); o.rotation.set(s.tx, 0, s.tz); o.scale.set(s.r, s.h + 6, s.r); o.updateMatrix(); stumpIM.setMatrixAt(i, o.matrix); stumpIM.setColorAt(i, s.c); }); }
  stumpIM.castShadow = true; stumpIM.receiveShadow = true; scene.add(stumpIM);
  console.error(`little-island: ${stumps.length} stumps, ${rimPiles.length} rim piles`);

  // fish around the stumps
  const fishes = [], rF = rng(8);
  for (let n = 0; n < 46; n++) {
    const f = fish(kit, scene, [0xf08a3a, 0xc9d3dc, 0xe0b040, 0xb8c4cc][n % 4]);
    const zone = n < 26 ? [8, 44] : n < 36 ? [44, 40] : [20, 66];
    fishes.push({ f, cx: zone[0] + (rF() - 0.5) * 22, cz: zone[1] + (rF() - 0.5) * 16, r: 1.5 + rF() * 3, w: (rF() < 0.5 ? -1 : 1) * (0.6 + rF() * 0.7), ph: rF() * 6.28, y: -0.12 - rF() * 0.25, s: 0.9 + rF() * 0.5, jump: n % 4 === 0 });
  }

  // ---------------- pots + columns (instanced) ----------------
  const pGeo = petalGeo();
  const petalIM = new THREE.InstancedMesh(pGeo, potMat, N * 4); petalIM.castShadow = true; petalIM.receiveShadow = true; scene.add(petalIM);
  const colGeo = new THREE.CylinderGeometry(0.85, 0.95, 1, 10); colGeo.translate(0, 0.5, 0);
  const colIM = new THREE.InstancedMesh(colGeo, colMat, N + rimPiles.length); colIM.castShadow = true; colIM.receiveShadow = true; scene.add(colIM);
  petalIM.frustumCulled = colIM.frustumCulled = false;
  const _o = new THREE.Object3D(), _q = new THREE.Quaternion(), _qy = new THREE.Quaternion(), UP = V3(0, 1, 0), _n = V3(0, 1, 0), _m = new THREE.Matrix4(), _s = V3(1, 1, 1), _p = V3(0, 0, 0);
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const potBase = (p, mix) => {                     // base point, tilt quaternion, depth for a pot at height-mix
    const H = lerp(9, p.H, mix), Dp = Math.min(POT_D, 0.5 * H);
    _n.set(-p.g[0] * mix, 1, -p.g[1] * mix).normalize(); const q = new THREE.Quaternion().setFromUnitVectors(UP, _n);
    const top = V3(p.x, H - 0.35, p.z), B = top.clone().sub(V3(0, Dp, 0).applyQuaternion(q));
    return { B, q, Dp, H };
  };
  // state(p) -> {pot: scale 0..1, col: 0..1 growth, mix: 0..1}
  function setPots(state) {
    pots.forEach((p, n) => {
      const st = state(p, n), { B, q, Dp } = potBase(p, st.mix);
      for (let k = 0; k < 4; k++) {
        if (st.pot < 0.001) { petalIM.setMatrixAt(n * 4 + k, ZERO); continue; }
        _qy.setFromAxisAngle(UP, k * Math.PI / 2); const qq = q.clone().multiply(_qy);
        _s.set(st.pot, Dp / POT_D * st.pot, st.pot); _m.compose(B, qq, _s); petalIM.setMatrixAt(n * 4 + k, _m);
      }
      if (st.col < 0.001) colIM.setMatrixAt(n, ZERO);
      else { _p.set(B.x, -2, B.z); _s.set(1, (B.y + 2.3) * st.col, 1); _m.compose(_p, _q.identity(), _s); colIM.setMatrixAt(n, _m); }
    });
    petalIM.instanceMatrix.needsUpdate = colIM.instanceMatrix.needsUpdate = true;
  }
  function setRim(k) {
    rimPiles.forEach(([x, z], i) => {
      const kk = typeof k === 'function' ? k(x, z) : k;
      if (kk < 0.001) colIM.setMatrixAt(N + i, ZERO);
      else { _p.set(x, -2, z); _s.set(0.5, 3.6 * kk, 0.5); _m.compose(_p, _q.identity(), _s); colIM.setMatrixAt(N + i, _m); }
    });
    colIM.instanceMatrix.needsUpdate = true;
  }

  // ---------------- park surface (cap), skirts, ledge ----------------
  const parkTex = canvasTex(1024, 1024, (g, w, h) => {
    const r = rnd(12); g.fillStyle = '#86b860'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 9000; n++) { g.fillStyle = r() > 0.5 ? `rgba(60,110,40,${0.15 + r() * 0.2})` : `rgba(170,210,120,${0.12 + r() * 0.2})`; g.fillRect(r() * w, r() * h, 3 + r() * 5, 3 + r() * 5); }
    const W = x => (x + 70) / 140 * w, Z = z => (z + 70) / 140 * h;
    g.strokeStyle = '#d9cdb2'; g.lineCap = 'round';
    const path = (pts, lw) => { g.lineWidth = lw; g.beginPath(); g.moveTo(W(pts[0][0]), Z(pts[0][1])); for (let k = 1; k < pts.length - 1; k++) { const xc = (W(pts[k][0]) + W(pts[k + 1][0])) / 2, yc = (Z(pts[k][1]) + Z(pts[k + 1][1])) / 2; g.quadraticCurveTo(W(pts[k][0]), Z(pts[k][1]), xc, yc); } g.lineTo(W(pts.at(-1)[0]), Z(pts.at(-1)[1])); g.stroke(); };
    path([[-60, -30], [-35, -18], [-10, -26], [12, -8], [24, 12], [38, 30], [46, 44]], 20);
    path([[-60, 32], [-36, 26], [-18, 36], [4, 30], [18, 14], [12, -8]], 18);
    path([[-30, -50], [-26, -24], [-36, 2], [-30, 26], [-14, 50]], 14);
    path([[20, -50], [24, -28], [30, -8], [24, 12]], 14);
    for (let n = 0; n < 700; n++) { const x = r() * w, y = r() * h; g.fillStyle = ['#f2d24a', '#e86aa0', '#ffffff', '#b07ad8', '#f08a3a'][n % 5]; g.beginPath(); g.arc(x, y, 2 + r() * 3, 0, 7); g.fill(); }
  });
  const capMat = new THREE.MeshStandardMaterial({ map: parkTex, roughness: 0.95 });
  const capPos = [], capUV = [], skPos = [];
  const capY = (x, z) => Hf(x, z) + 0.4;
  pots.forEach(p => {
    const c = [[p.x - HALF, p.z - HALF], [p.x + HALF, p.z - HALF], [p.x + HALF, p.z + HALF], [p.x - HALF, p.z + HALF]];
    for (const k of [0, 2, 1, 0, 3, 2]) { const [x, z] = c[k]; capPos.push(x, capY(x, z), z); capUV.push((x + 70) / 140, 1 - (z + 70) / 140); }
  });
  edges.forEach(([x0, z0, x1, z1]) => {
    const a = capY(x0, z0), b = capY(x1, z1), d = 2.4;
    skPos.push(x0, a, z0, x1, b, z1, x1, b - d, z1, x0, a, z0, x1, b - d, z1, x0, a - d, z0);
  });
  const capGeo = new THREE.BufferGeometry(); capGeo.setAttribute('position', new THREE.Float32BufferAttribute(capPos, 3)); capGeo.setAttribute('uv', new THREE.Float32BufferAttribute(capUV, 2)); capGeo.computeVertexNormals();
  const cap = new THREE.Mesh(capGeo, capMat); cap.receiveShadow = true; cap.castShadow = true; scene.add(cap);
  const skGeo = new THREE.BufferGeometry(); skGeo.setAttribute('position', new THREE.Float32BufferAttribute(skPos, 3)); skGeo.computeVertexNormals();
  const skirt = new THREE.Mesh(skGeo, new THREE.MeshStandardMaterial({ map: conTex, color: 0xe9e3d8, side: THREE.DoubleSide, roughness: 0.9 })); skirt.castShadow = true; scene.add(skirt);
  const capGrp = [cap, skirt];

  // planting: trees, shrubs, flowers
  const plants = new THREE.Group(); scene.add(plants);
  const rP = rng(19), trees = [], treeXZ = [];
  const inAmph = (x, z) => Math.hypot(x - AX, z - AZ) < 26 && x < AX + 8;
  for (let n = 0; n < 400 && trees.length < 84; n++) {
    const p = pots[Math.floor(rP() * N)], x = p.x + (rP() - 0.5) * 7, z = p.z + (rP() - 0.5) * 7;
    if (inAmph(x, z) || Math.hypot(x - gusPot.x, z - (gusPot.z + 4)) < 7) continue;
    if (treeXZ.some(([a, b]) => Math.hypot(a - x, b - z) < 5)) continue;
    const tr = kit.tree(plants, [x, capY(x, z) - 0.2, z], 1.3 + rP() * 0.9); trees.push(tr); treeXZ.push([x, z, tr.scale.x]);
  }
  const shrubs = [];
  for (let n = 0; n < 900 && shrubs.length < 420; n++) {
    const p = pots[Math.floor(rP() * N)], x = p.x + (rP() - 0.5) * 8.6, z = p.z + (rP() - 0.5) * 8.6;
    if (inAmph(x, z)) continue;
    const s = 0.5 + rP() * 0.7, c = [0x5f9a44, 0x4d8a3c, 0x7cad52, 0xb07ad8, 0xe8c64a, 0xd8668a][Math.floor(rP() * 6)];
    shrubs.push({ p: [x, capY(x, z) + s * 0.3, z], s: [s * 1.3, s, s * 1.3], ry: rP() * 3, c });
  }
  const shrubIM = instBoxes(plants, kit.mat(0xffffff, { unique: true }), shrubs, true, new THREE.IcosahedronGeometry(0.6, 0));
  // amphitheatre tiers
  const tiers = [], seatPts = [];
  for (let r = 7; r <= 22; r += 2.1) {
    const n = Math.round(Math.PI * r / 1.6);
    for (let k = 0; k <= n; k++) {
      const a = Math.PI / 2 + Math.PI * k / n, x = AX + Math.cos(a) * r, z = AZ + Math.sin(a) * r;
      if (!cellAt(x, z)) continue;
      const y = capY(x, z);
      tiers.push({ p: [x, y + 0.2, z], s: [1.15, 0.55, 1.75], ry: -a, c: 0xd9d2c4 });
      if ((k + Math.round(r)) % 3 === 0) seatPts.push([x, y + 0.45, z, a]);
    }
  }
  const tierIM = instBoxes(plants, kit.mat(0xffffff, { unique: true }), tiers);
  kit.box(plants, [7, 0.5, 14], 0xcfc6b4, [AX + 4, capY(AX + 4, AZ) - 0.1, AZ]);         // stage
  const seated = seatPts.filter((_, i) => i % 2 === 0).slice(0, 70).map(([x, y, z, a]) => { const p = kit.person(plants, [x, y - 0.25, z], 0.85); p.scale.y = 0.62; return p; });
  const walkers = [];
  for (let n = 0; n < 46; n++) {
    const p = pots[(n * 37) % N]; if (inAmph(p.x, p.z)) continue;
    walkers.push({ g: kit.person(plants, [p.x, 0, p.z]), cx: p.x, cz: p.z, r: 2 + (n % 3), w: (n % 2 ? 1 : -1) * 0.35, ph: n });
  }
  // the ledge for Gus's final perch (south edge)
  const GF = V3(gusPot.x - 1.2, 0, gusPot.z + HALF - 0.75);
  GF.y = Math.max(...[[-1.6, -0.55], [1.6, -0.55], [-1.6, 0.55], [1.6, 0.55], [0, 0]].map(([dx, dz]) => capY(GF.x + dx, GF.z + dz))) + 0.45;
  const ledge = kit.box(plants, [3.2, 1.3, 1.1], 0xe9e3d8, [GF.x, GF.y - 1.3, GF.z]);
  // gangways to the shore
  const gang = new THREE.Group(); scene.add(gang);
  for (const gz of [-31.5, 22.5]) {
    const row = pots.filter(p => Math.abs(p.z - gz) < 0.1); const ex = Math.min(...row.map(p => p.x)) - HALF, ey = capY(ex + 0.5, gz);
    const a = V3(SHORE, SY + 0.5, gz), b = V3(ex + 0.5, ey, gz), len = a.distanceTo(b);
    const deck = kit.box(gang, [len, 0.5, 4], 0xcfc8ba, [0, 0, 0], { center: true });
    deck.position.copy(a).lerp(b, 0.5); deck.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
    for (const s of [-1, 1]) { const rail = kit.box(gang, [len, 0.12, 0.12], 0x8e959c, [0, 0, 0], { center: true }); rail.position.copy(deck.position).add(V3(0, 1.1, 2 * s)); rail.rotation.z = deck.rotation.z; }
    for (let f = 0.15; f < 0.95; f += 0.2) { const p = a.clone().lerp(b, f); kit.box(gang, [0.7, p.y + 2, 0.7], 0xbdb6a8, [p.x, -2, gz]); }
    occB.push([SHORE, -6, gz - 3, ex + 1, Math.max(a.y, b.y) + 2.5, gz + 3]);
  }

  // ---------------- naive slab (S1-S2) ----------------
  const slab = new THREE.Group(); scene.add(slab);
  meshBox(slab, uvBox(PX1 - PX0, 1.2, PZ1 - PZ0, 8, 8), new THREE.MeshStandardMaterial({ map: conTex, color: 0xc9c4ba }), [(PX0 + PX1) / 2, 3.2, (PZ0 + PZ1) / 2]);
  for (let x = PX0 + 6; x < PX1; x += 18) for (const z of [PZ0 + 1, PZ1 - 1]) kit.box(slab, [0.25, 4, 0.25], 0x6a6f76, [x, 3.8, z]);
  const slabPeople = kit.crowd(slab, 36, [PX0 + 10, PZ0 + 10, PX1 - 10, PZ1 - 10], 3.8, 4);
  slab.visible = false;

  // ---------------- hero pot + generic pot builder ----------------
  function makePot(parent, withCol = true) {
    const g = new THREE.Group(); parent.add(g); const petals = [];
    for (let k = 0; k < 4; k++) { const piv = new THREE.Group(); piv.rotation.y = k * Math.PI / 2; g.add(piv); const inner = new THREE.Group(); inner.position.x = potW(0); piv.add(inner); const m = new THREE.Mesh(pGeo, potMat); m.position.x = -potW(0); m.castShadow = true; inner.add(m); petals.push(inner); }
    if (withCol) { const c = new THREE.Mesh(colGeo, colMat); c.scale.set(1, 6, 1); c.position.y = -5.8; c.castShadow = true; g.add(c); }
    g.userData.petals = petals; return g;
  }
  const hero = makePot(scene); hero.visible = false;
  const heroCol = new THREE.Mesh(colGeo, colMat); heroCol.castShadow = true; scene.add(heroCol); heroCol.visible = false;

  // ---------------- section cut-away (S5) ----------------
  const SX = 420, SZ = 320, SF = SZ + 10;
  const sect = new THREE.Group(); scene.add(sect); sect.visible = false;
  const mudTex = canvasTex(256, 512, (g, w, h) => { const r = rnd(3); g.fillStyle = '#6f5640'; g.fillRect(0, 0, w, h); for (let n = 0; n < 2600; n++) { const k = r(); g.fillStyle = k > 0.5 ? `rgba(48,36,24,${0.15 + r() * 0.25})` : `rgba(150,120,88,${0.15 + r() * 0.25})`; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 9, 1 + r() * 4, 0, 0, 7); g.fill(); } for (let n = 0; n < 40; n++) { g.fillStyle = 'rgba(160,150,130,0.6)'; g.beginPath(); g.arc(r() * w, r() * h, 2 + r() * 4, 0, 7); g.fill(); } });
  const rockTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(5); g.fillStyle = '#7c7f86'; g.fillRect(0, 0, w, h); for (let n = 0; n < 60; n++) { g.fillStyle = `rgba(${r() > 0.5 ? '40,42,48' : '170,172,178'},${0.3 + r() * 0.3})`; g.beginPath(); g.moveTo(r() * w, r() * h); for (let k = 0; k < 4; k++) g.lineTo(r() * w, r() * h); g.fill(); } });
  mudTex.repeat.set(3, 3); rockTex.repeat.set(3, 3);
  meshBox(sect, new THREE.BoxGeometry(80, 10, 20), new THREE.MeshStandardMaterial({ map: waterTex(5), color: 0x9fcfe8, transparent: true, opacity: 0.85 }), [SX, -5, SZ]);
  meshBox(sect, new THREE.BoxGeometry(80, 48, 20), new THREE.MeshStandardMaterial({ map: mudTex, roughness: 1 }), [SX, -34, SZ]);
  meshBox(sect, new THREE.BoxGeometry(80, 60, 20), new THREE.MeshStandardMaterial({ map: rockTex, roughness: 1 }), [SX, -88, SZ]);
  for (const dx of [-24, -15, -8, 9, 17, 27]) { const s = kit.box(sect, [0.6, 12 + (dx % 3), 0.6], 0x4e3c2c, [SX + dx, -13, SF + 0.4]); }
  const sPile = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 76, 12), colMat); sPile.castShadow = true; sect.add(sPile);
  const sBarge = new THREE.Group(); sect.add(sBarge); sBarge.position.set(SX + 4, 0, SF - 2);
  kit.box(sBarge, [26, 2.4, 14], 0x6b5e4e, [0, -1.2, 0]); kit.box(sBarge, [6, 3, 5], 0xf2b632, [6, 1.2, 0]);
  const leader = kit.box(sBarge, [1.4, 34, 1.4], 0xf2b632, [-4, 1.2, 4.6]);
  const sHammer = kit.box(sect, [2.6, 3.2, 2.6], 0x3a3f47, [0, 0, 0], { center: true });
  const sTip = t => { const k = clamp((t - T0(5) - 0.3) / (D(5) - 0.6)), n = 7, s = Math.floor(k * n), f = k * n - s; return -10 - (s + ease.out(Math.min(1, f * 3))) * (48 / n); };

  // ---------------- pile driver barge at the site (S6) ----------------
  const pd = new THREE.Group(); scene.add(pd); pd.position.set(PX1 + 14, 0, 6); pd.visible = false;
  kit.box(pd, [22, 2.4, 13], 0x6b5e4e, [0, -1.2, 0]); kit.box(pd, [6, 3.2, 6], 0xf2b632, [5, 1.2, -2]);
  kit.box(pd, [1.4, 30, 1.4], 0xf2b632, [-9, 1.2, 0]); kit.box(pd, [10, 1, 1], 0xf2b632, [-4.5, 30, 0]);
  const pdHammer = kit.box(pd, [2.4, 3, 2.4], 0x3a3f47, [-10.5, 20, 0], { center: true });
  const pdPile = kit.box(pd, [1.6, 18, 1.6], 0xd8d2c8, [-10.5, 0, 0]);
  const crew = kit.crowd(pd, 5, [-2, -5, 8, 5], 1.2, 12);

  // ---------------- precast yard upstream (S7) ----------------
  const YX = 0, YZ = -1000, yard = new THREE.Group(); scene.add(yard); yard.position.set(YX, 0, YZ); yard.visible = false;
  meshBox(yard, uvBox(160, 3, 110, 8, 8), new THREE.MeshStandardMaterial({ map: conTex, color: 0xbab3a6 }), [0, 0, 0]);
  const yardPots = [];
  for (let n = 0; n < 6; n++) { const p = makePot(yard, false); p.position.set(-30 + n * 11, 1.5 + 0.6, -20); kit.box(yard, [2.2, 0.6, 2.2], 0x9a958c, [-30 + n * 11, 1.5, -20]); yardPots.push(p); }
  for (let n = 0; n < 5; n++) { const p = makePot(yard, false); p.position.set(-30 + n * 11, 2.1, 22); kit.box(yard, [2.2, 0.6, 2.2], 0x9a958c, [-30 + n * 11, 1.5, 22]); }
  kit.box(yard, [2.2, 2.4, 2.2], 0x9a958c, [0, 1.5, 0]);                                  // assembly stand
  const asm = makePot(yard, false); asm.position.set(0, 3.9, 0);
  for (const s of [-1, 1]) kit.box(yard, [1, 16, 1], 0xf2b632, [s * 16, 1.5, -11]), kit.box(yard, [1, 16, 1], 0xf2b632, [s * 16, 1.5, 11]);
  kit.box(yard, [33, 1.2, 1.2], 0xf2b632, [0, 17.5, -11]); kit.box(yard, [33, 1.2, 1.2], 0xf2b632, [0, 17.5, 11]);
  const yCrew = kit.crowd(yard, 12, [-20, -10, 20, 12], 1.5, 21);
  const petalStack = [];
  for (let n = 0; n < 6; n++) { const pv = makePot(yard, false); pv.userData.petals.forEach((pt, k) => (pt.parent.visible = k === 0)); pv.position.set(30, 2.1 + n * 0.6, -8 + (n % 2) * 2); pv.rotation.set(0, n * 0.3, Math.PI / 2 - 0.2); petalStack.push(pv); }

  // ---------------- barges + crane (S8) ----------------
  const supply = new THREE.Group(); scene.add(supply); supply.visible = false;
  kit.box(supply, [44, 2.6, 15], 0x6b5e4e, [0, -1.3, 0]);
  const cargo = []; for (let n = 0; n < 4; n++) { const p = makePot(supply, false); p.position.set(-15 + n * 10, 2.4, 0); kit.box(supply, [2, 1.2, 2], 0x9a958c, [-15 + n * 10, 1.3, 0]); cargo.push(p); }
  const tug = boat(kit, scene, 14, 0xe2523c, 0xf4f1ea, 0x3a3f47); tug.visible = false;
  const cb = new THREE.Group(); scene.add(cb); cb.visible = false;
  kit.box(cb, [24, 2.6, 18], 0x5e5446, [0, -1.3, 0]);
  const LP = liftPot, lpB = potBase(LP, 0).B;
  const CBX = LP.x + 20, CBZ = LP.z + 26; cb.position.set(CBX, 0, CBZ);
  const cr = kit.crane(scene, [CBX, CBZ], 34, 34); cr.group.position.y = 1.3; cr.group.visible = false;
  const flyPot = makePot(scene, false); flyPot.visible = false;
  const SUPZ = LP.z + 46;
  const sxAt = t => lerp(LP.x + 150, LP.x - 6, prog(t, T0(8), D(8) * 0.45, ease.out));

  // ---------------- sun beams under the lifted corner (S10) ----------------
  const beams = new THREE.Group(); scene.add(beams); beams.visible = false;
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.22, depthWrite: false, fog: false });
  for (let n = 0; n < 7; n++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.6 + (n % 3), 16, 0.4), beamMat); b.position.set(LX - 8 + n * 3.5, 6, LZ + 8 - (n % 2) * 4); b.rotation.set(0.35, 0.4, -0.35); beams.add(b); }

  // ---------------- boats on the river ----------------
  const boats = [];
  [[220, 26, 0xffffff, 0xf4f1ea, 0x2f6fb0, 10], [300, 18, 0xffffff, 0xe9e2d4, 0xe2523c, -8], [400, 12, 0xe2523c, 0xf4f1ea, 0x3a3f47, 6], [480, 30, 0xf4f1ea, 0xffffff, 0x2a8a6a, -6]]
    .forEach(([x, len, h, c, s, v], n) => { const b = boat(kit, scene, len, h, c, s); boats.push({ b, x, v, z0: n * 300 }); });
  on(t => boats.forEach(o => { o.b.position.set(o.x, 0, -800 + (((o.z0 + o.v * t * 1.6) % 1600) + 1600) % 1600); o.b.rotation.y = o.v > 0 ? -Math.PI / 2 : Math.PI / 2; }));
  const hookFerry = boat(kit, scene, 30, 0xffffff, 0xf4f1ea, 0x2f6fb0);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const unfold = () => wings.forEach(c => c.scale.set(1, 1, 1));
  const mallet = new THREE.Group(); head.add(mallet); mallet.position.set(0.55, 0.12, 0); mallet.rotation.z = -0.9;
  kit.box(mallet, [0.06, 0.9, 0.06], 0xc89a5a, [0, 0, 0]);
  const mh = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 12), kit.mat(0xe2523c)); mh.rotation.x = Math.PI / 2; mh.position.y = 0.95; mallet.add(mh);
  mallet.visible = false;
  const mole = fish(kit, scene, 0xf08a3a); mole.scale.setScalar(1.35); mole.visible = false;
  const splash = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.08, 6, 18), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })); splash.rotation.x = Math.PI / 2; scene.add(splash); splash.visible = false;
  const GG = T0(12), GD = D(12);
  const POPS = [[0.25, 1.2, 0], [1.45, 2.35, 1], [2.6, 3.5, 2], [3.75, 9, 0]].map(([a, b, m]) => [GG + a * GD / 4.9, GG + b * GD / 4.9, m]);
  const WHACK = [GG + 1.25 * GD / 4.9, GG + 2.45 * GD / 4.9, GG + 3.6 * GD / 4.9];

  // ---------------- HUD overlays ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.8) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.66, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a';
  const wn = {
    stumps: wAt(/^stump/i, 0, T0(0) + 3.3), flat: wAt(/^flat/i, 1, T0(1) + 1.6),
    home: wAt(/^home/i, 2, T0(2) + 1.8), dark: wAt(/^dark/i, 2, T1(2) - 0.6), slab2: wAt(/^slab/i, 2, T0(2) + 3.2),
    twist: wAt(/^twist/i, 3, T0(3) + 0.5), tulip: wAt(/^tulip/i, 3, T1(3) - 0.8),
    n132: wAt(/^(132|one)/i, 4, T0(4) + 0.3), mud: wAt(/^mud/i, 5, T0(5) + 1.5), n200: wAt(/^(200|two)/i, 5, T0(5) + 3.5),
    n250: wAt(/^(250|over|two)/i, 6, T0(6) + 0.2), may: wAt(/^may/i, 6, T0(6) + 2.2),
    petals: wAt(/^petal/i, 7, T1(7) - 0.6), four: wAt(/^(4|four)/i, 7, T0(7) + 3.6),
    barges: wAt(/^barge/i, 8, T0(8)), crane: wAt(/^crane/i, 8, T0(8) + 3.2),
    fun: wAt(/^fun/i, 9, T0(9) + 0.4), n15: wAt(/^(15|fifteen)/i, 9, T0(9) + 3.2), n62: wAt(/^(62|sixty)/i, 9, T0(9) + 3.9),
    hills: wAt(/^hill/i, 10, T0(10) + 1.2), sun: wAt(/^sunlight/i, 10, T0(10) + 3.2),
    lawns: wAt(/^lawn/i, 11, T0(11) + 1.2), n700: wAt(/^(700|seven)/i, 11, T0(11) + 4.0),
    acres: wAt(/^acre/i, 13, T0(13) + 2.4), n2021: wAt(/^(2021|twenty)/i, 13, T0(13) + 3.6),
  };
  H(lbl('OLD PIER STUMPS', '#ffe9c2'), wn.stumps - 0.2, T0(1), 0, YA, 0.1);
  H(lbl('A FLAT SLAB?'), wn.flat - 0.2, T0(2), 0, YA, 0.11);
  H(lbl('PROTECTED FISH HOME', BLU), wn.home - 0.3, wn.slab2 + 0.4, 0, YA, 0.085);
  H(lbl('NO LIGHT', ORG), wn.slab2 + 0.4, T0(3), 0, YA, 0.12);
  H(lbl('CONCRETE TULIP', YEL), wn.tulip - 0.2, T0(4), 0, YA, 0.1);
  H(lbl('132 POTS', YEL), wn.n132 - 0.1, T0(5), 0, YA, 0.13);
  H(lbl('1 POT = 1 PILE'), T0(4) + 2.4, T0(5), 0, YB, 0.09);
  H(lbl('SOFT MUD', '#ffe9c2'), wn.mud - 0.2, T0(6), 0, YB, 0.1);
  H(lbl('≈ 200 FT TO ROCK', YEL), wn.n200 - 0.1, T0(6), 0, YA, 0.1);
  H(lbl('250+ PILES', YEL), wn.n250 - 0.1, T0(7), 0, YA, 0.12);
  H(lbl('MAY → NOV ONLY', BLU), wn.may - 0.1, T0(7), 0, YB, 0.1);
  H(lbl('4–6 PETALS', YEL), wn.four - 0.1, T0(8), 0, YA, 0.12);
  H(lbl('4 PER BARGE', BLU), wn.barges + 0.6, T0(9), 0, YA, 0.11);
  H(lbl('15 FT', BLU), wn.n15 - 0.1, T0(10), -0.42, YB, 0.11);
  H(lbl('62 FT', YEL), wn.n62 - 0.1, T0(10), 0.4, YA, 0.13);
  H(lbl('ROLLING HILLS', GRN), wn.hills - 0.3, T0(11), 0, YA, 0.11);
  H(lbl('SUN FOR THE FISH', YEL), wn.sun - 0.2, T0(11), 0, YB, 0.1);
  H(lbl('LAWNS + TREES', GRN), wn.lawns - 0.2, T0(12), 0, YA, 0.11);
  H(lbl('≈ 700 SEATS', YEL), wn.n700 - 0.1, T0(12), 0, YB, 0.11);
  H(lbl('FISH 3 : GUS 0', ORG), POPS[3][0] - 0.1, T0(13), 0, YA, 0.1);
  H(kit.bubble(scene, 'Rigged!', [0, 0, 0], 1), POPS[3][0] + 0.25, T0(13), -0.25, 0.55, 0.1);
  H(lbl('≈ 2.4 ACRES', GRN), wn.acres - 0.2, T0(14), 0, YA, 0.12);
  H(lbl('OPENED 2021', YEL), wn.n2021 - 0.1, T0(14), 0, YB, 0.1);
  H(lbl('LITTLE ISLAND'), T0(14) + 0.3, END + 1, 0, 1.3, 0.13);
  H(lbl('New York', '#ffe9c2'), T0(14) + 0.8, T0(15), 0, 0.82, 0.085);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(15) + 0.6, END + 1, 0.5, -0.47, 0.12);

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, 200, z + 140); sun.target.updateMatrixWorld(); };
  const potOrder = pots.map(p => Math.hypot(p.x - heroPot.x, p.z - heroPot.z)), maxOrd = Math.max(...potOrder);
  const westOrder = pots.map(p => (PX1 - p.x) / (PX1 - PX0) * 0.8 + ((p.z - PZ0) / (PZ1 - PZ0)) * 0.2);
  const placedS8 = p => p.z < LP.z - 12 || p.x < LP.x - 20;
  const mixAt = (t, p) => t < T0(9) ? 0 : prog(t, T0(9) + 0.3 + (potOrder[p.n] / maxOrd) * 1.2, 2.0, ease.inOut);
  let lastKey = '';
  on(t => {
    const gold = prog(t, T0(14) - 0.3, 1.4);
    setGolden(gold);
    if (gold === 0) {
      if (t >= T0(5) && t < T0(6)) focusSun(SX, SZ);
      else if (t >= T0(7) && t < T0(8)) focusSun(YX, YZ);
      else if (t >= T0(12) && t < T0(13)) focusSun(GUS0.x, GUS0.z);
      else focusSun(0, 0);
    }
    const far = (t >= T0(13) && t < T0(15)) || t < T0(2);
    scene.fog.near = far ? 400 : 260; scene.fog.far = far ? 1500 : 1000;
    wTex.offset.set(t * 0.03, t * 0.05);
    hookFerry.position.set(lerp(-60, 60, clamp(t / 6)) - 40, 0, -100); hookFerry.rotation.y = 0; hookFerry.visible = t < T0(1);

    // slab
    slab.visible = (t >= T0(1) && t < T0(2)) || (t >= T0(2) && t >= wn.slab2 - 0.6 && t < T0(3));
    if (t < T0(2)) slab.position.set(0, 45 * (1 - prog(t, T0(1) + 0.2, 0.7, ease.in)), 0);
    else slab.position.set(-170 * (1 - prog(t, wn.slab2 - 0.6, 1.0, ease.out)), 0, 0);
    slabPeople.forEach((p, n) => { p.position.x += Math.sin(t * 0.8 + n) * 0.02; p.position.y = 3.8 + Math.abs(Math.sin(t * 8 + n)) * 0.08; });

    // fish swim; scatter when the slab covers them
    const scat = t >= T0(2) && t < T0(3) ? prog(t, wn.slab2 + 0.2, 1.4) : 0;
    fishes.forEach((o, n) => {
      const a = o.ph + o.w * t; let x = o.cx + Math.cos(a) * o.r, z = o.cz + Math.sin(a) * o.r;
      x += scat * 40 * Math.cos(o.ph); z += scat * 30 + scat * 10 * Math.sin(o.ph);
      let y = o.y + Math.sin(t * 3 + n) * 0.06, pitch = 0;
      if (o.jump) { const ph = ((t * 0.55 + o.ph) % 1.6); if (ph < 0.6) { y = Math.sin(ph / 0.6 * Math.PI) * 1.4 - 0.1; pitch = (0.5 - ph / 0.6) * 1.6; } }
      o.f.position.set(x, y, z); o.f.rotation.set(0, -a - (o.w > 0 ? Math.PI / 2 : -Math.PI / 2), pitch); o.f.scale.setScalar(o.s);
      o.f.visible = t < T0(12) || t >= T0(13);
    });

    // hero pot (S3)
    const heroOn = t >= T0(3) && t < T0(4);
    hero.visible = heroCol.visible = heroOn;
    if (heroOn) {
      const rise = prog(t, T0(3) + 0.1, 1.3, ease.out), open = prog(t, T0(3) + 1.3, 1.6, ease.back);
      const by = lerp(-6, 4.25, rise);
      hero.position.set(heroPot.x, by, heroPot.z);
      heroCol.position.set(heroPot.x, -2, heroPot.z); heroCol.scale.set(1, Math.max(0.01, by + 2.3), 1);
      hero.userData.petals.forEach((pt, k) => (pt.rotation.z = 0.62 * (1 - open)));
      hero.rotation.y = (1 - open) * 0.8;
    }

    // instanced pots/columns per phase
    let key = 'none', state = null, rim = 0;
    if (t >= T0(4) && t < T0(6)) { key = t < T0(5) ? 'pop' + t : 'popdone'; state = (p, n) => { const k = t >= T0(5) ? 1 : prog(t, T0(4) + 0.1 + (potOrder[n] / maxOrd) * 2.2, 0.45, ease.back); return { pot: k, col: k, mix: 0 }; }; rim = 0; }
    else if (t >= T0(6) && t < T0(7)) { key = 'piles' + t; state = (p, n) => ({ pot: 0, col: prog(t, T0(6) + 0.2 + westOrder[n] * (D(6) - 0.8), 0.35, ease.out), mix: 0 }); rim = (x, z) => prog(t, T0(6) + 0.2 + ((PX1 - x) / (PX1 - PX0)) * (D(6) - 0.8), 0.35, ease.out); }
    else if (t >= T0(8) && t < T0(9)) { key = 'barge' + (t >= T1(8) - 0.25); state = (p, n) => ({ pot: placedS8(p) || (p === LP && t >= T1(8) - 0.25) ? 1 : 0, col: 1, mix: 0 }); rim = 1; }
    else if (t >= T0(9)) { key = t < T0(9) + 4 ? 'mix' + t : 'final'; state = (p, n) => ({ pot: 1, col: 1, mix: mixAt(t, p) }); rim = 1; }
    if (key !== lastKey) {
      lastKey = key;
      if (state) { setPots(state); setRim(rim); petalIM.visible = colIM.visible = true; } else petalIM.visible = colIM.visible = false;
    }
    const capOn = t >= T0(9) && mixAt(t, loPot) >= 0.999 && pots.every(p => mixAt(t, p) >= 0.999);
    capGrp.forEach(m => (m.visible = capOn || t >= T0(10)));
    // planting grows in S11 (trees pop), already there after
        plants.visible = t >= T0(10);
    trees.forEach((tr, n) => { const b = treeXZ[n][2]; const k = prog(t, T0(10) + (n % 20) * 0.05, 0.45, ease.back); tr.scale.setScalar(Math.max(0.001, b * k)); tr.visible = k > 0.002; });
    shrubIM.visible = t >= T0(10); tierIM.visible = t >= T0(10);
    seated.forEach((p, n) => (p.visible = t >= T0(11) + 1.5 + (n % 25) * 0.08));
    walkers.forEach(w => { const a = w.ph + w.w * t, x = w.cx + Math.cos(a) * w.r, z = w.cz + Math.sin(a) * w.r; w.g.position.set(x, capY(x, z) - 0.1 + Math.abs(Math.sin(t * 7 + w.ph)) * 0.06, z); w.g.visible = t >= T0(11) + 0.6; });
    ledge.visible = t >= T0(10);
    beams.visible = t >= T0(10) && t < T0(11);
    beamMat.opacity = 0.14 + 0.1 * Math.sin(t * 3);

    // section
    sect.visible = t >= T0(5) && t < T0(6); bed.visible = !sect.visible;
    if (sect.visible) {
      const tip = sTip(t), hit = (t - T0(5) - 0.3) / (D(5) - 0.6) * 7 % 1;
      sPile.position.set(SX, tip + 38, SF + 0.8);
      sHammer.position.set(SX, tip + 76 + 1.6 + 2.5 * Math.max(0, 1 - hit * 3) * 0 + 3 * (hit > 0.35 ? (hit - 0.35) / 0.65 : 0), SF + 0.8);
    }
    // pile driver
    pd.visible = t >= T0(6) && t < T0(7);
    if (pd.visible) { const h = (t * 2.2) % 1; pdHammer.position.y = 12 + (h < 0.25 ? (1 - h / 0.25) * 0 : (h - 0.25) / 0.75 * 5); crew.forEach((c, n) => (c.position.x += Math.sin(t * 2 + n) * 0.01)); }
    // yard
    yard.visible = t >= T0(7) && t < T0(8);
    if (yard.visible) {
      asm.userData.petals.forEach((pt, k) => {
        const a = T0(7) + 0.3 + k * 0.75, kk = prog(t, a, 0.6, ease.out);
        pt.parent.visible = t >= a - 0.4; pt.position.x = potW(0) + (1 - kk) * 5; pt.position.y = (1 - kk) * 6; pt.rotation.z = -(1 - kk) * 0.6;
      });
      asm.rotation.y = t * 0.15;
      yCrew.forEach((c, n) => { c.position.x += Math.sin(t * 1.3 + n) * 0.02; c.position.y = 1.5 + Math.abs(Math.sin(t * 7 + n)) * 0.06; });
    }
    // barges + crane
    const bOn = t >= T0(8) && t < T0(9);
    supply.visible = cb.visible = cr.group.visible = tug.visible = bOn;
    if (bOn) {
      const sx = sxAt(t);
      supply.position.set(sx, 0, SUPZ); tug.position.set(sx + 30, 0, SUPZ); tug.rotation.y = Math.PI;
      const lift = prog(t, T0(8) + D(8) * 0.45, D(8) * 0.5, ease.inOut);
      const from = V3(sx + 15, 2.4, SUPZ), up = V3(sx + 15, 22, SUPZ), over = V3(lpB.x, 22, lpB.z), to = lpB.clone();
      let p;
      if (lift < 0.3) p = from.clone().lerp(up, ease.inOut(lift / 0.3));
      else if (lift < 0.75) p = up.clone().lerp(over, ease.inOut((lift - 0.3) / 0.45));
      else p = over.clone().lerp(to, ease.inOut((lift - 0.75) / 0.25));
      flyPot.visible = lift > 0 && t < T1(8) - 0.25; flyPot.position.copy(p);
      cargo[3].visible = !(lift > 0);
      cr.aim(p.x, p.y + POT_D + 0.5 - 1.3, p.z);
    } else flyPot.visible = false;

    // Gus gag (S12)
    let gOn = false;
    mole.visible = splash.visible = false; mallet.visible = false;
    if (t >= GG && t < T0(13)) {
      gOn = true; gus.scale.setScalar(1); fold(); mallet.visible = true;
      gus.position.copy(GUS0);
      // which spot is Gus aiming at
      let face = Math.PI * 0.5, nod = 0;
      WHACK.forEach((w, i) => {
        const m = MOLE[POPS[i][2]];
        const a = Math.atan2(-(m.z - GUS0.z), m.x - GUS0.x);
        if (t >= w - 0.55) face = a;
        const d = t - w; if (d > -0.15 && d < 0.35) nod = d < 0 ? (d + 0.15) / 0.15 : Math.max(0, 1 - d / 0.35);
      });
      if (t >= POPS[3][0]) face = Math.atan2(-(MOLE[0].z - GUS0.z), MOLE[0].x - GUS0.x) + 0.9;
      gus.rotation.set(0, face, 0);
      head.rotation.set(0, 0, -0.9 * nod);
      POPS.forEach(([a, b, mi]) => {
        if (t < a || t >= b) return;
        const m = MOLE[mi], up = Math.min(prog(t, a, 0.22, ease.out), 1 - prog(t, b - 0.2, 0.2, ease.in));
        mole.visible = true; mole.position.set(m.x, lerp(-1.0, 0.75, up), m.z); mole.rotation.set(0, Math.atan2(-(GUS0.z - m.z), GUS0.x - m.x), Math.PI / 2 - 0.35 + 0.1 * Math.sin(t * 9));
        splash.visible = true; splash.position.set(m.x, 0.05, m.z); splash.scale.setScalar(0.6 + prog(t, a, 0.5) * 1.2); splash.material.opacity = 0.8 * (1 - prog(t, a, 0.6));
      });
    } else if (t >= T0(15) - 0.01) {
      gOn = true; gus.scale.setScalar(1);
      const landK = prog(t, T0(15), 0.7, ease.out);
      gus.position.copy(GF).add(V3(-2.4 * (1 - landK), 0.35 * Math.sin(landK * Math.PI), -0.3 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + 1.12, 0);
      if (landK < 0.98) { unfold(); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.5 + 0.12 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.03 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const finalA = t => lerp(0.42, -0.12, clamp((t - T0(15)) / (END - T0(15))));
  const camDirF = t => { const a = finalA(t); return [Math.sin(a), Math.cos(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');
  const hp = heroPot, lp = lpB;
  const s10pos = cat([[-26, 10, 73], [-4, 10, 72], [24, 8.5, 70], [48, 5.5, 66], [54, 4.3, 61]]);
  const s10look = cat([[-16, 9, 30], [4, 10, 30], [30, 11, 36], [38, 10, 36], [30, 9, 26]]);

  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }));
  dir.post.push((t, cam) => { cam.rotateY(0.008 * Math.sin(t * 4.7) + 0.004 * Math.sin(t * 11.3)); cam.rotateX(0.007 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  dir
    // S0 hook: skim fast and low down a lane through the old stumps toward the skyline
    .follow(0, (t, u) => { const z = lerp(150, 80, u); return { pos: [LANE + 0.25 * Math.sin(u * 5), lerp(0.9, 1.7, u), z], look: [LANE - lerp(4, 14, u), lerp(1.6, 3.2, u), z - 30] }; }, { fov: 70 })
    // S1 the flat slab drops onto the pier
    .follow(T0(1), (t, u) => { const a = lerp(0.9, 0.4, u), R = lerp(120, 98, u); return { pos: [Math.sin(a) * R, lerp(26, 20, u), Math.cos(a) * R], look: [0, 3, 0] }; }, { fov: 60 })
    // S2 at water level among the stumps; the slab slides over and the fish flee
    .follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(26, 15, k), lerp(1.8, 1.4, k), lerp(61, 53, k)], look: [lerp(10, 4, k), 0.1, lerp(46, 40, k)] }; }, { fov: 64 })
    // S3 one tulip pot rises and opens
    .follow(T0(3), (t, u) => { const a = lerp(0.9, -0.3, u), R = lerp(20, 15, u); return { pos: [hp.x + Math.sin(a) * R, lerp(4, 9, u), hp.z + Math.cos(a) * R], look: [hp.x, lerp(3, 6, u), hp.z] }; }, { fov: 60 })
    // S4 the field of pots pops up among the stumps
    .follow(T0(4), (t, u) => { const a = lerp(-0.15, 0.85, u), R = lerp(78, 92, u); return { pos: [Math.sin(a) * R, lerp(14, 30, u), Math.cos(a) * R], look: [0, 6, 0] }; }, { fov: 60 })
    // S5 cut-away: follow the pile down through the mud to rock
    .follow(T0(5), (t, u) => { const tip = sTip(t); return { pos: [SX + lerp(8, 3, u), tip + 5, SF + lerp(40, 34, u)], look: [SX, tip + 3, SF] }; }, { fov: 56 })
    // S6 piles marching across the site, pile driver hammering
    .follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(PX1 + 30, PX1 + 10, k), lerp(7, 4.5, k), lerp(64, 38, k)], look: [lerp(PX1 - 10, PX1 - 30, k), 3, lerp(20, 0, k)] }; }, { fov: 62 })
    // S7 the precast yard: petals clamp onto a column head
    .follow(T0(7), (t, u) => { const a = lerp(1.0, -0.8, u), R = lerp(14, 11, u); return { pos: [YX + Math.sin(a) * R, lerp(8, 6.5, u), YZ + Math.cos(a) * R], look: [YX, 6.5, YZ] }; }, { fov: 60 })
    // S8 barge with four pots arrives, floating crane sets one on its pile
    .follow(T0(8), (t, u) => { const k = ease.cruise(u), sx = sxAt(t); return { pos: [sx + lerp(30, 22, k), lerp(6, 15, k), SUPZ + lerp(16, 22, k)], look: [lerp(sx + 2, LP.x + 4, k), lerp(3, 10, k), lerp(SUPZ, LP.z + 8, k)] }; }, { fov: 62 })
    // S9 every pot rises to its own height: low along the south-west edge
    .follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(84, 70, k), lerp(5, 9.5, k), lerp(80, 66, k)], look: [lerp(40, 34, k), lerp(9, 12, k), lerp(38, 30, k)] }; }, { fov: 62 })
    // S10 skim the rolling hills, over the high corner and down under it
    .follow(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: s10pos.getPoint(k).toArray(), look: s10look.getPoint(k).toArray() }; }, { fov: 64 })
    // S11 lawns, trees and the amphitheatre
    .follow(T0(11), (t, u) => { const a = lerp(1.9, 0.9, u), R = lerp(44, 36, u); return { pos: [AX + Math.sin(a) * R, lerp(26, 20, u), AZ + Math.cos(a) * R], look: [AX - 8, 8, AZ] }; }, { fov: 62 })
    // S12 Gus vs the fish
    .follow(T0(12), (t, u) => { return { pos: [GUS0.x + lerp(-1.0, 0.7, u), GUS0.y + 1.0, GUS0.z + lerp(5.6, 5.0, u)], look: [GUS0.x, GUS0.y + 2.6, GUS0.z - 1.2] }; }, { fov: 54 })
    // S13 aerial orbit: the whole park on its pots
    .follow(T0(13), (t, u) => { const a = lerp(2.15, 1.45, u), R = lerp(118, 102, u); return { pos: [Math.sin(a) * R, lerp(60, 46, u), Math.cos(a) * R], look: [0, 8, 0] }; }, { fov: 60 })
    // S14 golden-hour reveal toward the skyline
    .follow(T0(14), (t, u) => { const a = lerp(1.2, 0.75, u), R = lerp(104, 86, u); return { pos: [Math.sin(a) * R, lerp(22, 18, u), Math.cos(a) * R], look: [-12, 12, 0] }; }, { fov: 60 })
    // S15 Gus on the ledge, camera gliding toward him
    .follow(T0(15), (t, u) => {
      const d = lerp(8.5, 8.1, clamp((t - T0(15)) / (END - T0(15)))), cy = GF.y + 0.7 + 0.196 * d;
      const [dx, dz] = camDirF(t);
      return { pos: [GF.x + dx * d, cy, GF.z + dz * d], look: [GF.x, cy, GF.z] };
    }, { fov: 34 });

  dir.punch([wn.home, wn.twist, wn.n132, wn.n200, wn.n250, wn.four, wn.fun, wn.n62, wn.n700, POPS[3][0], wn.acres, wn.n2021, T0(14) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.9, type: 'thud' });
  for (let c = 0; c < 7; c++) sfx.push({ t: T0(5) + 0.3 + (c + 0.33) / 7 * (D(5) - 0.6), type: 'thud' });
  WHACK.forEach(t => sfx.push({ t, type: 'thud' }));
  sfx.push({ t: T1(8) - 0.25, type: 'thud' }, { t: wn.n62, type: 'ding' }, { t: T0(14) + 0.3, type: 'ding' });

  // ---------------- framing check: the camera must never sit inside geometry ----------------
  const stumpGrid = new Map(); stumps.forEach(s => { const k = Math.round(s.x / 4) + ',' + Math.round(s.z / 4); (stumpGrid.get(k) || stumpGrid.set(k, []).get(k)).push(s); });
  const blocked = (p, t) => {
    const inSect = t >= T0(5) && t < T0(6);
    if (!inSect && p.y < 0.5) return 'water';
    if (inSect) return Math.abs(p.x - SX) < 41 && Math.abs(p.z - SZ) < 11 && p.y < 0.5 ? 'section' : null;
    if (occB.some(b => p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5])) return 'box';
    const c = cellAt(p.x, p.z);
    if (c && t >= T0(3)) {
      const mix = mixAt(t, c), { B, H } = potBase(c, mix);
      const top = (t >= T0(10) ? capY(p.x, p.z) + 1.2 : H) + 1.0;
      const nearC = Math.hypot(p.x - c.x, p.z - c.z) < 1.8;
      if (p.y < top && (nearC || p.y > B.y - 0.6)) return 'park';
    }
    if (t >= T0(10)) for (const [x, z, s] of treeXZ) if (Math.hypot(p.x - x, p.z - z) < 1.6 * s && p.y < capY(x, z) + 4.2 * s) return 'tree';
    const k0 = Math.round(p.x / 4), k1 = Math.round(p.z / 4);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const s of stumpGrid.get((k0 + a) + ',' + (k1 + b)) || []) if (Math.hypot(p.x - s.x, p.z - s.z) < s.r + 0.6 && p.y < s.h + 0.5) return 'stump';
    return null;
  };
  for (let t = 0.03; t < END; t += 0.1) { dir.apply(t); const why = blocked(camera.position, t); if (why) console.error(`little-island: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
