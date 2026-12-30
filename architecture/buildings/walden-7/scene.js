// Walden 7 (Sant Just Desvern, near Barcelona, 1975): scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Story: 446 homes beside an old cement factory. Not a corridor slab: one ~30 m2 cube is the unit, flats are 1-4 cubes,
// cubes stack into 18 towers that curve and join; the dark core is hollowed into courtyards open to the sky, crossed by
// bridges and balconies (streets in the air); roof pools; Gus zip-lines into a neighbour's dinner; loose tiles -> painted 1995.
import { instBoxes, withFollow, placeHud, local, headPivot, boxUV, cypress } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wAt = (re, i) => (W.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s;
  const CLOTH = [0x2f6fb3, 0xb8323a, 0xf2c14e, 0x3a9a6a, 0xffffff, 0x8a4fb0, 0xe8762e, 0x1d3557];
  const col = new THREE.Color();
  const _o = new THREE.Object3D();
  const r0 = rng(1975);
  const solids = [];   // axis-aligned [x0,x1,z0,z1,y0,y1,visFn] for camera checks
  const addAABB = (x0, x1, z0, z1, y0, y1, vis = null) => solids.push([x0, x1, z0, z1, y0, y1, vis]);

  // ---------------- ground, roads, city, hills ----------------
  const cTex = (w, h, draw, rep = [1, 1]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.repeat.set(...rep); return t; };
  const speck = (base, n, a, seed) => (g, w, h) => { const rr = rng(seed); g.fillStyle = base; g.fillRect(0, 0, w, h); for (let k = 0; k < n; k++) { g.fillStyle = rr() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; const s = 2 + rr() * 6; g.fillRect(rr() * w, rr() * h, s, s); } };
  { const m = new THREE.Mesh(new THREE.BoxGeometry(3000, 0.1, 3000), new THREE.MeshStandardMaterial({ map: cTex(256, 256, speck('#c9bb98', 900, 0.08, 4), [300, 300]), roughness: 0.95 })); m.position.y = -0.25; m.receiveShadow = true; scene.add(m); }
  { const t = cTex(256, 256, (g, w, h) => { speck('#d8ccb2', 500, 0.06, 6)(g, w, h); g.strokeStyle = 'rgba(120,100,80,0.28)'; g.lineWidth = 3; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, k * 64); g.lineTo(w, k * 64); g.stroke(); } }, [104 / 8, 84 / 8]);
    const m = new THREE.Mesh(new THREE.BoxGeometry(104, 0.08, 84), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); m.position.set(0, -0.16, 4); m.receiveShadow = true; scene.add(m); }
  const roadM = new THREE.MeshStandardMaterial({ map: cTex(256, 256, speck('#5a5d60', 1400, 0.12, 8), [200, 200]), roughness: 0.9 }), dashes = [], walks = [];
  const RS = -42, RN = 52, RW = -52, RE = 50;
  for (const z of [RS, RN]) { kit.box(scene, [1400, 0.06, 10], 0, [0, 0, z], { material: roadM }); for (let x = -700; x < 700; x += 6) dashes.push({ p: [x, 0.08, z], s: [3, 0.02, 0.18] }); walks.push({ p: [0, 0.07, z - 6.5], s: [1400, 0.14, 3] }, { p: [0, 0.07, z + 6.5], s: [1400, 0.14, 3] }); }
  for (const x of [RW, RE]) { kit.box(scene, [10, 0.065, 1400], 0, [x, 0, 0], { material: roadM }); for (let z = -700; z < 700; z += 6) dashes.push({ p: [x, 0.09, z], s: [0.18, 0.02, 3] }); }
  instBoxes(scene, kit.mat(0xf2f0e6), dashes, false); instBoxes(scene, kit.mat(0xcfc6b4), walks, false);
  const winTex = (base, seed) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const rr = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = rr() < 0.3 ? '#7d6a58' : '#5d5650'; g.fillRect(x * 32 + 9, y * 32 + 8, 14, 18); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x * 32 + 7, y * 32 + 25, 18, 2); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  const cityMats = ['#e6dac2', '#d8c29e', '#eee8dc', '#d9b9a2', '#cbc3b4'].map((b, i) => new THREE.MeshStandardMaterial({ map: winTex(b, 11 + i), roughness: 0.9 }));
  const roofM = kit.mat(0xb0634a);
  const cityR = rng(31);
  const addBlock = (x, z, w, d, h) => { const m = new THREE.Mesh(boxUV(w, h, d, 3.2), cityMats[Math.floor(cityR() * cityMats.length)]); m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true; scene.add(m);
    if (cityR() < 0.5) kit.box(scene, [w + 0.6, 0.5, d + 0.6], 0, [x, h, z], { material: roofM });
    addAABB(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0, h + 0.6); };
  for (let x = -520; x < 520; x += 30) for (let z = -520; z < 520; z += 30) {
    const cx = x + 15, cz = z + 15;
    if (Math.abs(cx) < 68 && cz > -64 && cz < 70) continue;
    if (cx > -150 && cx < -56 && cz > -36 && cz < 50) continue;   // factory grounds
    if (Math.abs(cz - RS) < 22 || Math.abs(cz - RN) < 20 || Math.abs(cx - RW) < 20 || Math.abs(cx - RE) < 20) continue;
    if (cityR() < 0.1) continue;
    const far = Math.max(Math.abs(cx), Math.abs(cz));
    addBlock(cx, cz, 15 + cityR() * 9, 14 + cityR() * 10, 8 + cityR() * (far < 150 ? 12 : 22));
  }
  // Collserola-style hills to the north and west (no empty horizon)
  { const hr = rng(5); for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), kit.mat(n % 2 ? 0x8d9866 : 0x7f8c5c)); const a = -0.6 + n / 15 * 2.6;
    m.position.set(Math.sin(a) * -620 + (hr() - 0.5) * 80, -30, Math.cos(a) * 620); m.scale.set(170 + hr() * 90, 95 + hr() * 70, 150); scene.add(m); } }

  // ---------------- the old cement factory (west of the plot) ----------------
  const FAB = new THREE.Group(); scene.add(FAB);
  const concM = kit.mat(0xc7bead);
  for (let a = 0; a < 4; a++) for (let b = 0; b < 2; b++) {
    const x = -112 + a * 9.5, z = 0 + b * 9.5, h = 28 + (a + b) % 2 * 4;
    const s = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, h, 14), concM); s.position.set(x, h / 2, z); s.castShadow = s.receiveShadow = true; FAB.add(s);
    const cpp = new THREE.Mesh(new THREE.ConeGeometry(4.3, 3, 14), concM); cpp.position.set(x, h + 1.5, z); cpp.castShadow = true; FAB.add(cpp);
    addAABB(x - 4.5, x + 4.5, z - 4.5, z + 4.5, 0, h + 3);
  }
  { const ch = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.4, 52, 12), kit.mat(0xb7ad9b)); ch.position.set(-124, 26, 26); ch.castShadow = true; FAB.add(ch); addAABB(-127, -121, 23, 29, 0, 52); }
  for (const [x, z, w, h, d] of [[-98, -22, 34, 13, 16], [-76, 28, 20, 17, 14], [-120, -4, 10, 22, 26]]) { kit.box(FAB, [w, h, d], 0xc2b8a5, [x, 0, z]); addAABB(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0, h); }
  { const L = []; for (const [x, z, w, h, d] of [[-98, -22, 34, 13, 16], [-76, 28, 20, 17, 14]]) for (let k = 0; k < Math.floor(w / 4); k++) L.push({ p: [x - w / 2 + 2 + k * 4, h * 0.55, z - d / 2 - 0.05], s: [1.6, h * 0.5, 0.1] }); instBoxes(FAB, kit.mat(0x6d625a), L, false); }
  const cyp = []; { const cr = rng(9); for (let n = 0; n < 34; n++) { const x = -140 + cr() * 80, z = -34 + cr() * 80; if (Math.hypot(x + 98, z + 22) < 20 || (x > -118 && x < -78 && z > -6 && z < 16)) continue; cyp.push(cypress(kit, FAB, [x, 0, z], 0.9 + cr() * 0.5)); } }

  // ---------------- street life: trees, lamps, cars, walkers ----------------
  const trees = [];
  for (let x = -330; x < 330; x += 12) { trees.push(kit.tree(scene, [x, 0, RS - 8.6], 1.3 + r0() * 0.4)); if (Math.abs(x) > 50 && Math.abs(x + 5 - RW) > 9 && Math.abs(x + 5 - RE) > 9) trees.push(kit.tree(scene, [x + 5, 0, RS + 8.8], 1.2 + r0() * 0.5)); if (Math.abs(x) > 60) trees.push(kit.tree(scene, [x + 6, 0, RN + 8.6], 1.3 + r0() * 0.4)); }
  for (let z = -300; z < 300; z += 14) if (z < RS - 10 || z > RN + 10) trees.push(kit.tree(scene, [RW - 8.6, 0, z], 1.3 + r0() * 0.4));
  // plot planting: cypresses + trees around the building
  for (let x = -40; x <= 40; x += 10) if (x < -5 || x > 25) cyp.push(cypress(kit, scene, [x, 0, -31.5], 0.75));
  { const L = []; for (let x = -330; x < 330; x += 22) { L.push({ p: [x, 3.2, RS - 6.9], s: [0.18, 6.4, 0.18] }, { p: [x, 6.3, RS - 6.2], s: [0.15, 0.15, 1.5] }); } instBoxes(scene, kit.mat(0x4a4f55), L, false); }
  const cars = [];
  for (let n = 0; n < 16; n++) cars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7], 0), x0: n * 70 + (n % 3) * 9, v: n % 2 ? 9 : -11, road: 'S' });
  for (let n = 0; n < 10; n++) cars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[(n + 3) % 7], 0), x0: n * 90, v: n % 2 ? 10 : -9, road: 'W' });
  on(t => cars.forEach(m => { const s = -560 + (((m.x0 + m.v * t) % 1120) + 1120) % 1120;
    if (m.road === 'S') { m.c.position.set(s, 0, m.v > 0 ? RS - 2.5 : RS + 2.5); m.c.rotation.y = m.v > 0 ? 0 : Math.PI; }
    else { m.c.position.set(m.v > 0 ? RW + 2.5 : RW - 2.5, 0, s); m.c.rotation.y = m.v > 0 ? -Math.PI / 2 : Math.PI / 2; } }));
  const walkers = [];
  for (let n = 0; n < 22; n++) walkers.push({ p: local(kit, scene, [0, 0, 0], CLOTH[n % 8]), x0: n * 23, v: n % 2 ? 1.3 : -1.4, z: n < 14 ? RS + (n % 2 ? 6.1 : 6.9) : -29 + (n % 2) * 1.0 });
  on(t => walkers.forEach((w, n) => { const span = n < 14 ? 400 : 70; const x = -span / 2 + (((w.x0 + w.v * t) % span) + span) % span; w.p.position.set(x, 0.14 + Math.abs(Math.sin(t * 8 + w.x0)) * 0.05, w.z); w.p.rotation.y = w.v > 0 ? 0 : Math.PI;
    w.p.visible = !(n >= 14 && t >= T0(14) - 0.3 && t < T0(16)); }));

  // ---------------- the building: cubes on a grid, 18 towers ----------------
  const C = 5, FH = 3.2, NX = 14, NZ = 10, LEAN = 1.5, KB = 0.003, MW = C - 0.28, MH = FH - 0.22;
  const HOLES = [[2, 3, 2, 4], [5, 6, 1, 2], [5, 6, 5, 7], [8, 9, 2, 4], [11, 12, 5, 7]];   // A E B C D
  const HA = 0, HE = 1, HB = 2, HC = 3, HD = 4;
  const CUT = new Set(['0,0', '0,1', '1,0', '13,0', '12,0', '13,1', '0,9', '0,8', '1,9', '13,9', '13,8', '12,9']);
  const holeOf = (i, j) => HOLES.findIndex(h => i >= h[0] && i <= h[1] && j >= h[2] && j <= h[3]);
  const inPlan = (i, j) => i >= 0 && i < NX && j >= 0 && j < NZ && !CUT.has(i + ',' + j);
  const bend = (x, y, z) => [x, y, z + KB * x * x];
  const gx = i => (i - 6.5) * C, gz = j => (j - 4.5) * C;
  const towers = [];
  for (let b = 0; b < 3; b++) for (let a = 0; a < 6; a++) towers.push({ i: 1.1 + a * 2.36 + (b % 2) * 0.5, j: 1.2 + b * 3.4, b, a });
  const hr = rng(77);
  towers.forEach((T, k) => { T.k = k; T.h = T.b === 2 ? 15 + Math.floor(hr() * 2) : T.b === 1 ? 13 + Math.floor(hr() * 4) : 12 + Math.floor(hr() * 3);
    const dx = T.i - 6.5, dz = T.j - 4.5, L = Math.hypot(dx, dz) || 1; T.dx = dx / L; T.dz = dz / L; T.cells = []; T.alt = k % 2; });
  const POOL1 = 4, POOL2 = 1; towers[POOL1].h = 16; towers[POOL2].h = 11; [3, 5, 9, 10, 11].forEach(k => (towers[k].h = Math.min(towers[k].h, 14)));
  const TW = {};
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) if (inPlan(i, j)) {
    let best = 0, bd = 1e9; towers.forEach((T, k) => { const d = Math.hypot(T.i - i, (T.j - j) * 1.1); if (d < bd) { bd = d; best = k; } });
    TW[i + ',' + j] = best; if (holeOf(i, j) < 0) towers[best].cells.push([i, j]);
  }
  const hAt = (i, j) => inPlan(i, j) ? towers[TW[i + ',' + j]].h : 0;
  const P = (i, j, f) => { const T = towers[TW[i + ',' + j]], l = LEAN * Math.pow(Math.max(0, f) / 15, 1.6); const x0 = gx(i) + T.dx * l, z0 = gz(j) + T.dz * l; return { x: x0, y: f * FH, z: z0 + KB * x0 * x0, r: -Math.atan(2 * KB * x0) }; };
  const L2W = (p, lx, ly, lz) => { const c = Math.cos(p.r), s = Math.sin(p.r); return [p.x + lx * c + lz * s, p.y + ly, p.z - lx * s + lz * c]; };
  const ROOM = { i: 5, j: 0, f: 7 };
  const TILEC = [[8, 0], [9, 0]], TILEF = [1, 2, 3, 4];
  const isTileFace = (i, j, f, nx, nz) => nz === -1 && TILEC.some(([a, b]) => a === i && b === j) && TILEF.includes(f);
  const VOX = [];
  const vr = rng(11);
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) if (inPlan(i, j)) {
    const core = holeOf(i, j) >= 0, T = towers[TW[i + ',' + j]];
    for (let f = 0; f < T.h; f++) {
      const p = P(i, j, f);
      VOX.push({ i, j, f, core, t: T.k, ...p, room: i === ROOM.i && j === ROOM.j && f === ROOM.f, top: f === T.h - 1, delay: f / 16 * 2.3 + (T.k % 6) * 0.05 + vr() * 0.15, ldelay: (15 - f) * 0.05 + vr() * 0.35, shade: vr() });
    }
  }
  const tA = T0(5) + 0.15;
  const tHollow = (wAt(/^hollow/i, 7) ?? T0(7) + 1.0) - 0.15;
  const tDark = T0(6) + 0.3;
  // per-voxel state: dy, sc, vis
  const vS = VOX.map(() => ({ dy: 0, sc: 1, vis: false }));
  const setVoxState = t => VOX.forEach((v, n) => {
    const st = vS[n];
    if (t < tA) { st.vis = false; return; }
    const k = prog(t, tA + v.delay, 0.42, ease.out);
    st.vis = k > 0.001; st.dy = 12 * (1 - k); st.sc = 0.35 + 0.65 * k;
    if (v.core) { const L = prog(t, tHollow + v.ldelay, 1.1, ease.in); st.dy += 90 * L; st.sc *= 1 - 0.6 * L; if (L >= 0.999) st.vis = false; }
  });
  const ATT = [];
  const attMesh = (geo, material, list, cast = true) => { const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length)); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; m.count = list.length; scene.add(m); ATT.push({ m, list }); return m; };
  const poseAtt = (t) => ATT.forEach(({ m, list }) => { list.forEach((a, i) => {
    const v = VOX[a.v], st = vS[a.v];
    if (!st.vis || (a.hide && a.hide(t))) _o.scale.set(0, 0, 0);
    else { const sc = st.sc, c = Math.cos(v.r), s = Math.sin(v.r), lx = a.lp[0] * sc, ly = a.lp[1] * sc, lz = a.lp[2] * sc;
      _o.position.set(v.x + lx * c + lz * s, v.y + st.dy + ly, v.z - lx * s + lz * c); _o.rotation.set(0, v.r + (a.ry || 0), 0); _o.scale.set(a.s[0] * sc, a.s[1] * sc, a.s[2] * sc); }
    _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); }); m.instanceMatrix.needsUpdate = true; });
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const RED = 0xb5543d, REDL = 0xc2654c;
  // modules
  const modList = [], coreList = [], winList = [], balList = [], parList = [], capList = [], deckList = [];
  VOX.forEach((v, n) => {
    if (v.room) return;
    (v.core ? coreList : modList).push({ v: n, lp: [0, FH / 2, 0], s: [MW, MH, MW] });
    if (v.core) return;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = v.i + di, nj = v.j + dj;
      const exposed = !inPlan(ni, nj) || holeOf(ni, nj) >= 0 || hAt(ni, nj) <= v.f;
      if (!exposed || isTileFace(v.i, v.j, v.f, di, dj)) continue;
      const along = di ? [0.12, 1.5, 2.0] : [2.0, 1.5, 0.12];
      const fx = di * MW / 2, fz = dj * MW / 2;
      const bal = (v.i * 3 + v.j * 5 + v.f * 2 + (di + 2) * 7 + dj) % 3 === 0 && v.f > 0;
      winList.push({ v: n, lp: [fx + di * 0.04, bal ? 1.3 : 1.65, fz + dj * 0.04], s: bal ? (di ? [0.12, 2.2, 1.6] : [1.6, 2.2, 0.12]) : along });
      if (bal) {
        balList.push({ v: n, lp: [fx + di * 0.55, 0.12, fz + dj * 0.55], s: di ? [1.1, 0.16, 2.8] : [2.8, 0.16, 1.1] });
        parList.push({ v: n, lp: [fx + di * 1.06, 0.68, fz + dj * 1.06], s: di ? [0.12, 0.95, 2.8] : [2.8, 0.95, 0.12] });
      }
    }
    if (v.top) {
      if (v.t === POOL1 || v.t === POOL2) deckList.push({ v: n, lp: [0, FH - 0.11 + 0.125, 0], s: [C - 0.05, 0.25, C - 0.05] });
      else capList.push({ v: n, lp: [0, FH - 0.11, 0], s: [1, 1, 1], ry: towers[v.t].alt ? Math.PI / 2 : 0 });
    }
  });
  const modTex = cTex(128, 128, (g, w, h) => { const rr = rng(21); g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 12; x++) { const v = 238 + Math.floor(rr() * 17); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x * w / 12 + 1, y * h / 8 + 1, w / 12 - 2, h / 8 - 2); }
    g.fillStyle = 'rgba(0,0,0,0.13)'; for (let x = 0; x <= 12; x++) g.fillRect(x * w / 12 - 0.5, 0, 1, h); for (let y = 0; y <= 8; y++) g.fillRect(0, y * h / 8 - 0.5, w, 1);
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 4, w, 4); });
  const modMat = new THREE.MeshStandardMaterial({ map: modTex, roughness: 0.88 });
  const modM = attMesh(unitBox, modMat, modList);
  const coreM = attMesh(unitBox, new THREE.MeshStandardMaterial({ map: modTex, roughness: 0.88 }), coreList);
  attMesh(unitBox, kit.mat(0x51302a), winList, false);
  attMesh(unitBox, kit.mat(REDL), balList);
  attMesh(unitBox, kit.mat(REDL), parList);
  { const g = new THREE.CylinderGeometry(MW / 2, MW / 2, MW, 12, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); attMesh(g, kit.mat(0xb95c44), capList); }
  attMesh(unitBox, kit.mat(0xe4d8c4), deckList);
  modList.forEach((a, i) => modM.setColorAt(i, col.set(RED).offsetHSL(0, 0, (VOX[a.v].shade - 0.5) * 0.04)));
  modM.instanceColor.needsUpdate = true;
  const setCoreColor = k => { coreList.forEach((a, i) => coreM.setColorAt(i, col.set(RED).offsetHSL(0, 0, (VOX[a.v].shade - 0.5) * 0.04).lerp(new THREE.Color(0x1a1820), k))); coreM.instanceColor.needsUpdate = true; };
  setCoreColor(0);
  const VOXSOLID = VOX.map((v, n) => n).filter(n => !VOX[n].room);

  // ---------------- tiles (S14) + fresh paint (S15) on the south face of cells 8,0 and 9,0 ----------------
  const tileFaces = VOX.map((v, n) => n).filter(n => isTileFace(VOX[n].i, VOX[n].j, VOX[n].f, 0, -1));
  const TL = [], tr2 = rng(3);
  tileFaces.forEach(n => { for (let a = 0; a < 9; a++) for (let b = 0; b < 6; b++) TL.push({ n, lx: -MW / 2 + (a + 0.5) * MW / 9, ly: 0.11 + (b + 0.5) * MH / 6, pop: tr2() < 0.4, td: tr2(), sh: tr2() }); });
  const tileM = new THREE.InstancedMesh(unitBox, kit.mat(0xffffff, { unique: true }), TL.length); tileM.castShadow = true; tileM.receiveShadow = true; tileM.frustumCulled = false; scene.add(tileM);
  TL.forEach((q, i) => tileM.setColorAt(i, col.set(0xb85a41).offsetHSL((q.sh - 0.5) * 0.02, 0, (q.sh - 0.5) * 0.06)));
  tileM.instanceColor.needsUpdate = true;
  const paintM = kit.mat(0xc75b40, { roughness: 0.55 });
  const paints = tileFaces.map(n => { const v = VOX[n]; const g = new THREE.BoxGeometry(MW, MH, 0.05); g.translate(0, -MH / 2, 0); const m = new THREE.Mesh(g, paintM); m.receiveShadow = true;
    const p = L2W(v, 0, FH - 0.11, -MW / 2 - 0.05); m.position.set(...p); m.rotation.y = v.r; m.visible = false; scene.add(m); return { m, v, top: v.y + FH - 0.11 }; });
  const wallZ = L2W(VOX[tileFaces[0]], 0, 0, -MW / 2)[2];
  const CRX = (gx(8) + gx(9)) / 2;
  const cradle = new THREE.Group(); scene.add(cradle); cradle.visible = false;
  kit.box(cradle, [6.2, 0.18, 1.1], 0x7d858c, [0, 0, 0]); kit.box(cradle, [6.2, 1.0, 0.08], 0xd9dde0, [0, 0.18, -0.52]); kit.box(cradle, [0.08, 1.0, 1.1], 0xd9dde0, [-3.06, 0.18, 0]); kit.box(cradle, [0.08, 1.0, 1.1], 0xd9dde0, [3.06, 0.18, 0]);
  const painter = local(kit, cradle, [0.6, 0.18, 0], 0xffffff); const roller = kit.box(cradle, [0.08, 1.6, 0.08], 0x333333, [1.0, 0.9, 0.35]);
  const ropes = [-2.8, 2.8].map(x => kit.box(cradle, [0.05, 1, 0.05], 0x333333, [x, 0, 0]));

  // ---------------- roof pools ----------------
  const pools = [];
  for (const k of [POOL1, POOL2]) {
    const T = towers[k], cells = T.cells.slice().sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    let pair = null; for (const [i, j] of cells) if (T.cells.some(([a, b]) => a === i + 1 && b === j)) { pair = [i, j]; break; }
    if (!pair) pair = cells[0];
    const pa = P(pair[0], pair[1], T.h), pb = TW[(pair[0] + 1) + ',' + pair[1]] === k ? P(pair[0] + 1, pair[1], T.h) : pa;
    const cx = (pa.x + pb.x) / 2, cz = (pa.z + pb.z) / 2, y = T.h * FH + 0.14, r = pa.r, len = pb === pa ? C - 1.6 : 2 * C - 2.4;
    const g = new THREE.Group(); g.position.set(cx, y, cz); g.rotation.y = r; scene.add(g);
    kit.box(g, [len + 0.5, 0.22, C - 2.1], 0xf1ece2, [0, 0, 0]);
    const w = kit.box(g, [len, 0.24, C - 2.6], 0x49a9d4, [0, 0.0, 0]); w.material = kit.mat(0x49a9d4, { roughness: 0.25, metalness: 0.1 });
    const swim = []; for (let n = 0; n < 3; n++) { const p = local(kit, g, [0, -1.05, 0], CLOTH[(n + k) % 8]); swim.push(p); }
    for (let n = 0; n < 3; n++) { kit.box(g, [1.9, 0.35, 0.7], 0xffffff, [-len / 2 + 1.2 + n * 2.4, 0, C / 2 - 0.6]); }
    pools.push({ g, swim, len, k, cx, cz, y, r, pair });
  }
  on(t => pools.forEach(pl => pl.swim.forEach((p, n) => { p.visible = t < T0(18); const ph = t * 0.6 + n * 2.1 + pl.k; p.position.set(Math.sin(ph) * (pl.len / 2 - 0.8), -1.05 + 0.05 * Math.sin(t * 5 + n), (n - 1) * 0.7); p.rotation.y = Math.cos(ph) > 0 ? 0 : Math.PI; })));
  pools.forEach(pl => (pl.g.visible = false));

  // ---------------- bridges across the courtyards ----------------
  const BR = [];   // {g, A, B, h, f, j}
  const brM = kit.mat(0xd27a5e), railM = kit.mat(0xe9e3d8);
  const addBridge = (hole, j, f) => {
    const [i0, i1] = HOLES[hole]; if (hAt(i0 - 1, j) <= f || hAt(i1 + 1, j) <= f || !inPlan(i0 - 1, j) || !inPlan(i1 + 1, j)) return null;
    const A = L2W(P(i0 - 1, j, f), MW / 2, 0, 0), B = L2W(P(i1 + 1, j, f), -MW / 2, 0, 0);
    const len = Math.hypot(B[0] - A[0], B[2] - A[2]), g = new THREE.Group(); g.position.set(...A); g.rotation.y = -Math.atan2(B[2] - A[2], B[0] - A[0]); scene.add(g);
    kit.box(g, [len, 0.32, 2.0], 0, [len / 2, -0.32, 0], { material: brM });
    for (const s of [-1, 1]) kit.box(g, [len, 0.9, 0.08], 0, [len / 2, 0, s * 0.96], { material: railM });
    const b = { g, A, B, len, hole, j, f }; BR.push(b); g.visible = false; return b;
  };
  for (let f = 2; f < 14; f++) addBridge(HA, f % 2 ? 2 : 4, f);
  for (const [j, f] of [[5, 3], [7, 4], [5, 6], [7, 7], [5, 9], [7, 10], [5, 12]]) addBridge(HB, j, f);
  for (const [j, f] of [[2, 3], [4, 5], [3, 8], [2, 11], [4, 13]]) addBridge(HC, j, f);
  for (const [j, f] of [[1, 4], [2, 8], [1, 11]]) addBridge(HE, j, f);
  for (const [j, f] of [[5, 2], [7, 3]]) addBridge(HD, j, f);
  const ZB = addBridge(HD, 7, 11);    // Gus's launch bridge
  const tBridge = (wAt(/^bridges/i, 8) ?? T0(8) + 1.2) - 0.2;
  BR.forEach((b, n) => { b.delay = (b.f / 14) * 1.6 + (b.hole * 0.13) + (n % 3) * 0.08; });
  on(t => BR.forEach(b => { const k = t < T0(5) + 1 ? 0 : t < T0(8) ? 0 : prog(t, tBridge + b.delay, 0.6, ease.out); b.g.visible = k > 0.002; b.g.scale.set(Math.max(0.001, k), 1, 1); }));
  // sun shafts in the courtyards (S7)
  const shaftM = new THREE.MeshBasicMaterial({ color: 0xffe7a8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const shafts = HOLES.map(([i0, i1, j0, j1]) => { const cx = (gx(i0) + gx(i1)) / 2, cz = (gz(j0) + gz(j1)) / 2, b = bend(cx, 0, cz); const m = new THREE.Mesh(new THREE.BoxGeometry((i1 - i0 + 1) * C - 2.5, 60, (j1 - j0 + 1) * C - 2.5), shaftM); m.position.set(b[0], 30, b[2]); m.rotation.y = -Math.atan(2 * KB * cx); m.visible = false; scene.add(m); return m; });
  on(t => { const k = t >= tHollow + 0.6 && t < T0(8) + 1.5 ? Math.min(prog(t, tHollow + 0.6, 1.2), 1 - prog(t, T0(8), 1.4)) : 0; shaftM.opacity = 0.16 * k; shafts.forEach(m => (m.visible = k > 0.001)); });

  // people on courtyard B bridges (S9) and around
  const bFolk = [];
  BR.filter(b => b.hole === HB || b.hole === HA || b.hole === HC).forEach((b, n) => { for (const s of [0, 1]) { const p = local(kit, b.g, [0, 0, 0], CLOTH[(n * 2 + s) % 8]); p.visible = false; bFolk.push({ p, b, s, n }); } });
  on(t => bFolk.forEach(q => {
    q.p.visible = t >= tBridge + q.b.delay + 0.6 && t < T0(12) && q.b.g.visible;
    if (!q.p.visible) return;
    const meet = q.b.len / 2 + (q.s ? 0.45 : -0.45);
    const start = q.s ? q.b.len - 0.8 : 0.8;
    const k = clamp((t - (T0(9) - 0.3 + (q.n % 3) * 0.25)) / 2.0);
    const x = t < T0(9) ? start + (q.s ? -1 : 1) * ((t * 0.8 + q.n) % 1.5) : lerp(start, meet, ease.out(k));
    q.p.position.set(x, -0.02 + (k < 1 ? Math.abs(Math.sin(t * 8 + q.n)) * 0.06 : Math.abs(Math.sin(t * 9 + q.s)) * 0.12), (q.s ? 0.35 : -0.35));
    q.p.rotation.y = q.s ? Math.PI : 0; q.p.rotation.z = k >= 1 ? 0.12 * Math.sin(t * 7 + q.s * 2) : 0;
  }));

  // ---------------- the flat (S10): an open cube at ROOM with windows both ways ----------------
  const RV = VOX.find(v => v.room);
  const room = new THREE.Group(); room.position.set(RV.x, RV.y, RV.z); room.rotation.y = RV.r; scene.add(room); room.visible = false;
  { const wallC = 0xf1e7d6, IN = MW;
    kit.box(room, [IN, 0.2, IN], 0xc98b6b, [0, 0.0, 0]); kit.box(room, [IN, 0.2, IN], 0xf6efe4, [0, MH - 0.09, 0]);
    for (const s of [-1, 1]) kit.box(room, [0.14, MH, IN], wallC, [s * (IN / 2 - 0.07), 0.11, 0]);
    for (const s of [-1, 1]) { const z = s * (IN / 2 - 0.07);
      kit.box(room, [IN, 0.85, 0.14], wallC, [0, 0.11, z]); kit.box(room, [IN, MH - 2.75, 0.14], wallC, [0, 2.85, z]);
      for (const q of [-1, 1]) kit.box(room, [0.75, 1.95, 0.14], wallC, [q * (IN / 2 - 0.375), 0.95, z]);
      kit.box(room, [IN - 1.5, 0.08, 0.3], 0xe0d4c0, [0, 0.95, z - s * 0.1]); }
    kit.box(room, [1.4, 0.75, 0.8], 0xa0704a, [1.1, 0.2, 0.3]); kit.box(room, [1.8, 0.5, 0.8], 0x3f6f8f, [-1.3, 0.2, -1.2]);
    const pl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 0), kit.mat(0x5e9a4e)); pl.position.set(-1.8, 0.9, 1.6); room.add(pl); kit.box(room, [0.4, 0.5, 0.4], 0xb06a4a, [-1.8, 0.2, 1.6]);
    local(kit, room, [-1.5, 0.2, 0.9], CLOTH[1]); }
  const roomP = (lx, ly, lz) => V3(...L2W(RV, lx, ly, lz));

  // ---------------- dinner balcony in courtyard D + zip line ----------------
  const FB = 6, BV = P(12, 4, FB), BA = L2W(BV, -C / 2, 0, MW / 2);
  const balc = new THREE.Group(); balc.position.set(...BA); balc.rotation.y = BV.r; scene.add(balc); balc.visible = false;
  kit.box(balc, [6.4, 0.26, 3.0], 0xd27a5e, [0, 0, 1.45]); kit.box(balc, [6.4, 1.0, 0.1], 0xe9e3d8, [0, 0.26, 2.95]); for (const s of [-1, 1]) kit.box(balc, [0.1, 1.0, 3.0], 0xe9e3d8, [s * 3.15, 0.26, 1.45]);
  kit.box(balc, [2.6, 0.08, 1.2], 0xf4efe6, [0, 0.98, 1.5]); for (const [x, z] of [[-1.15, 1.0], [1.15, 1.0], [-1.15, 2.0], [1.15, 2.0]]) kit.box(balc, [0.08, 0.72, 0.08], 0x7a5a40, [x, 0.26, z]);
  const plates = []; for (let n = 0; n < 6; n++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.05, 12), kit.mat(0xffffff)); const x = -0.85 + (n % 3) * 0.85, z = n < 3 ? 1.2 : 1.8; m.position.set(x, 1.09, z); m.userData.p0 = m.position.clone(); balc.add(m); plates.push(m); }
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 10), kit.mat(0xd04a3a)); m.position.set(0, 1.21, 1.5); balc.add(m); plates.push(m); m.userData.p0 = m.position.clone(); }
  const family = [[-1.75, 1.5, 0], [1.75, 1.5, Math.PI], [0, 0.55, Math.PI / 2]].map(([x, z, ry], n) => { const p = local(kit, balc, [x, -0.15, z], CLOTH[(n + 4) % 8]); p.rotation.y = ry; p.userData.ry = ry; return p; });
  const B2W = (lx, ly, lz) => { const c = Math.cos(BV.r), s = Math.sin(BV.r); return V3(BA[0] + lx * c + lz * s, BA[1] + ly, BA[2] - lx * s + lz * c); };
  const ZS = V3(...L2W(P(12, 8, 11), -C / 2, 3.2, -MW / 2 - 0.1));      // anchor on the north wall, over the launch bridge
  const ZE = B2W(0, 2.6, 0.05);                                           // anchor on the south wall above the table
  const zipLine = kit.rod(scene, ZS.toArray(), ZE.toArray(), 0.03, 0x2b2b2b); zipLine.visible = false;
  const zipAt = k => ZS.clone().lerp(ZE, k);
  const kStart = 0.12, kEnd = (() => { const tbl = B2W(0, 1.1, 1.5); const d = ZE.clone().sub(ZS); return clamp(tbl.clone().sub(ZS).dot(d) / d.lengthSq()); })();

  // ---------------- S1 slab, S3-S4 cubes, S0 raining cubes ----------------
  const slabTex = winTex('#c9c4bb', 99); slabTex.repeat.set(1, 1);
  const slab = new THREE.Mesh(boxUV(66, 44, 13, 3.2), new THREE.MeshStandardMaterial({ map: slabTex, roughness: 0.9 })); slab.geometry.translate(0, 22, 0); slab.position.set(0, 0, 2); slab.castShadow = slab.receiveShadow = true; scene.add(slab); slab.visible = false;
  const cubeM = kit.mat(RED), cwinM = kit.mat(0x51302a);
  const mkCube = (parent) => { const g = new THREE.Group(); kit.box(g, [MW, MH, MW], 0, [0, 0, 0], { material: cubeM }); kit.box(g, [1.8, 1.5, 0.12], 0, [0, 1.0, -MW / 2 - 0.03], { material: cwinM }); parent.add(g); return g; };
  const demo = new THREE.Group(); scene.add(demo); demo.visible = false;
  const CZ = -8;
  const combos = [
    { cells: [[0, 0]], x: -8, z: -14 }, { cells: [[0, 0], [1, 0]], x: 2, z: -14 }, { cells: [[0, 0], [1, 0], [0, 1]], x: -12, z: -4 }, { cells: [[0, 0], [1, 0], [0, 0, 1], [1, 0, 1]], x: 3, z: -2 },
  ];
  const wn = {
    n446: wAt(/^(446|four)/i, 0), bcn: wAt(/^barcelona/i, 0), factory: wAt(/^factory/i, 0), slab: wAt(/^slab/i, 1), corridor: wAt(/^corridor/i, 1),
    rush: wAt(/^rush/i, 2), live: wAt(/^live/i, 2), cube: wAt(/^cube/i, 3), n30: wAt(/^(30|thirty)/i, 3), studio: wAt(/^studio/i, 4), two: wAt(/^two/i, 4), three: wAt(/^three/i, 4), four: wAt(/^four/i, 4), bigger: wAt(/^bigger/i, 4),
    n18: wAt(/^(18|eighteen)/i, 5), curve: wAt(/^curve/i, 5), dark: wAt(/^dark/i, 6), hollow: wAt(/^hollow/i, 7), sky: wAt(/^sky/i, 7), fun: wAt(/^fun/i, 8), streets: wAt(/^streets/i, 8),
    bump: wAt(/^bump/i, 9), square: wAt(/^square/i, 9), city: wAt(/^city/i, 10), courts: wAt(/^courtyard/i, 10), roof: wAt(/^roof/i, 11), two2: wAt(/^two/i, 11), pools: wAt(/^pools/i, 11),
    zip: wAt(/^zip/i, 12), style: wAt(/^style/i, 12), skids: wAt(/^skids/i, 13), table: wAt(/^table/i, 13), tiles: wAt(/^tiles/i, 14), glue: wAt(/^glue/i, 14),
    y1995: wAt(/^(1995|nineteen)/i, 15), painted: wAt(/^painted/i, 15), y1975: wAt(/^(1975|nineteen)/i, 16), air: wAt(/^air/i, 16), walden: wAt(/^walden/i, 17),
  };
  const comboT = [wn.cube ?? T0(3) + 1.5, wn.two ?? T0(4) + 1.4, wn.three ?? T0(4) + 1.8, wn.four ?? T0(4) + 2.2];
  const tDrop = T0(3) + 0.25;
  const demoCubes = [];
  combos.forEach((cb, ci) => cb.cells.forEach(([a, b, up], n) => { const g = mkCube(demo); demoCubes.push({ g, ci, n, x: cb.x + a * C, y: (up || 0) * FH, z: cb.z + b * C, from: ci === 0 ? 0 : (n % 2 ? 1 : -1) }); }));
  const demoMan = local(kit, demo, [-8 + 3.6, 0, -14 - 2.2], CLOTH[0]);
  on(t => {
    demo.visible = t >= T0(3) && t < T0(5);
    if (!demo.visible) return;
    demoCubes.forEach(d => {
      if (d.ci === 0) { const k = prog(t, tDrop, 0.55, ease.in); d.g.visible = t >= tDrop; d.g.position.set(d.x, d.y + 26 * (1 - k), d.z); return; }
      const t0 = comboT[d.ci] - 0.25 + d.n * 0.12, k = prog(t, t0, 0.45, ease.back);
      d.g.visible = t >= t0; d.g.position.set(d.x + d.from * 9 * (1 - clamp(k, 0, 1.2)), d.y + (d.y > 0 ? 6 * (1 - clamp(k)) : 0), d.z);
    });
  });
  sfx.push({ t: tDrop + 0.55, type: 'thud' }); comboT.slice(1).forEach(t => sfx.push({ t: t + 0.2, type: 'thud' }));
  // S0 rain of cubes onto the empty plot
  const rain = []; { const rr = rng(46); for (let n = 0; n < 46; n++) { const g = mkCube(scene); g.visible = false; rain.push({ g, x: -30 + rr() * 60, z: -18 + rr() * 38, t0: 0.4 + rr() * 4.6, ry: rr() * 3, sp: 0.6 + rr() * 0.6 }); } }
  on(t => rain.forEach(q => { q.g.visible = t < T0(1) && t >= q.t0 - 1.4; if (!q.g.visible) return; const k = clamp((t - (q.t0 - 1.4)) / 1.4); q.g.position.set(q.x, 60 * (1 - k * k), q.z); q.g.rotation.set(0, q.ry + (1 - k) * 3, 0); }));

  // ---------------- S2 corridor (far away) ----------------
  const corr = new THREE.Group(); corr.position.set(0, 0, -900); scene.add(corr); corr.visible = false;
  const CL = 70, CW = 2.4, CH = 2.8;
  { const wm = kit.mat(0x77716a);
    kit.box(corr, [CL, 0.1, CW + 1], 0x4a4540, [0, -0.1, 0]); kit.box(corr, [CL, 0.2, CW + 1], 0x5a5650, [0, CH, 0]);
    for (const s of [-1, 1]) kit.box(corr, [CL, CH, 0.3], 0, [0, 0, s * (CW / 2 + 0.15)], { material: wm });
    kit.box(corr, [0.3, CH, CW], 0x3a3632, [CL / 2, 0, 0]); kit.box(corr, [0.3, CH, CW], 0x3a3632, [-CL / 2, 0, 0]);
    const L = []; for (let x = -CL / 2 + 3; x < CL / 2; x += 6) L.push({ p: [x, CH - 0.06, 0], s: [0.5, 0.06, 0.25] });
    instBoxes(corr, kit.mat(0xfff0c0, { emissive: 0xffe6a0, emissiveIntensity: 1.2 }), L, false);
    const lino = []; for (let x = -CL / 2; x < CL / 2; x += 1.2) lino.push({ p: [x, 0.001, 0], s: [0.04, 0.01, CW] }); instBoxes(corr, kit.mat(0x3a3530), lino, false); }
  const cDoors = [];
  for (let x = -CL / 2 + 2.5; x < CL / 2 - 1; x += 4) for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(x - 0.45, 0, s * (CW / 2 - 0.02)); corr.add(piv);
    kit.box(piv, [0.9, 2.1, 0.06], [0x5a3d2b, 0x2c3e5a, 0x3e4a2f][Math.floor(r0() * 3)], [0.45, 0, 0]);
    kit.box(corr, [0.9, 2.1, 0.04], 0x15110e, [x, 0, s * (CW / 2 + 0.01)]);
    cDoors.push({ piv, s, open: r0() < 0.75 });
  }
  const cFolk = [];
  for (let n = 0; n < 8; n++) cFolk.push({ p: local(kit, corr, [0, 0, 0], CLOTH[(n + 2) % 8]), x0: n * 9, v: n % 2 ? 2.2 : -2.0, z: n % 2 ? 0.55 : -0.55 });
  on(t => { corr.visible = t >= T0(2) && t < T0(3); if (!corr.visible) return;
    cDoors.forEach((d, n) => { const shut = T0(2) + 0.6 + (n % 9) * 0.3; d.piv.rotation.y = d.s * (d.open ? 1.3 * (1 - prog(t, shut, 0.18, ease.in)) : 0); });
    cFolk.forEach(f => { const x = -CL / 2 + 2 + (((f.x0 + f.v * t) % (CL - 4)) + (CL - 4)) % (CL - 4); f.p.position.set(x, Math.abs(Math.sin(t * 11 + f.x0)) * 0.07, f.z); f.p.rotation.y = f.v > 0 ? 0 : Math.PI; f.p.rotation.z = (f.v > 0 ? -1 : 1) * 0.12; }); });
  for (let k = 0; k < 8; k++) sfx.push({ t: T0(2) + 0.78 + k * 0.3, type: 'thud' });

  // ---------------- Gus ----------------
  const GS = 0.7, GSF = 1.25;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const head = headPivot(gus);
  const wingPivots = gus.children.filter(c => c.isGroup && c.userData.side);
  const fold = () => wingPivots.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
  const unfold = () => wingPivots.forEach(c => c.scale.set(1, 1, 1));
  const pulley = new THREE.Group(); scene.add(pulley); pulley.visible = false;
  kit.box(pulley, [0.35, 0.25, 0.18], 0xf2b632, [0, -0.12, 0], { center: true }); const strap = kit.box(pulley, [0.05, 0.75, 0.05], 0x333333, [0, -0.62, 0], { center: true });
  // ending spot: POOL1 roof, south edge next to the pool
  const PL1 = pools[0];
  const GUSF = (() => { const c = Math.cos(PL1.r), s = Math.sin(PL1.r), lx = -1.2, lz = -(C - 2.1) / 2 - 0.75; return V3(PL1.cx + lx * c + lz * s, PL1.y, PL1.cz - lx * s + lz * c); })();

  // ---------------- overlays (HUD) ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const Y1 = 1.12, Y2 = 0.8;
  const YEL = { color: '#ffd34a' }, REDC = { color: '#ff7a5c' }, BLU = { color: '#8fd6ff' };
  H(lbl('446 HOMES', YEL), wn.n446 ?? 0.6, T0(1), 0, Y1, 0.11);
  H(lbl('NEAR BARCELONA'), wn.bcn ?? 2.4, T0(1), 0, Y2, 0.07);
  H(lbl('ONE BIG SLAB?'), wn.slab ?? T0(1) + 1.6, T0(2), 0, Y1, 0.1);
  H(lbl('LONG CORRIDORS', REDC), wn.corridor ?? T0(1) + 2.8, T0(2), 0, Y2, 0.075);
  H(lbl('JUST RUSH THROUGH', REDC), wn.rush ?? T0(2) + 2.0, T0(3), 0, Y1, 0.085);
  H(lbl('ONE CUBE', YEL), wn.cube ?? T0(3) + 1.6, T0(4), 0, Y1, 0.1);
  H(lbl('≈ 30 m²'), wn.n30 ?? T0(3) + 2.4, T0(4), 0, Y2, 0.08);
  H(lbl('1 CUBE = STUDIO', YEL), wn.studio ?? T0(4) + 0.6, comboT[1] - 0.05, 0, Y1, 0.09);
  H(lbl('UP TO 4 CUBES', YEL), comboT[1], T0(5), 0, Y1, 0.09);
  H(lbl('18 TOWERS', YEL), wn.n18 ?? T0(5) + 1.4, T0(6), 0, Y1, 0.11);
  H(lbl('TOO DARK INSIDE', REDC), wn.dark ? wn.dark - 0.5 : T0(6) + 1.8, T0(7), 0, Y1, 0.085);
  H(lbl('HOLLOW IT OUT', YEL), wn.hollow ?? T0(7) + 1.0, (wn.sky ?? T0(7) + 3.6) - 0.05, 0, Y1, 0.09);
  H(lbl('OPEN TO THE SKY', BLU), wn.sky ?? T0(7) + 3.6, T0(8), 0, Y1, 0.09);
  H(lbl('STREETS IN THE AIR', YEL), wn.streets ?? T0(8) + 4.0, T0(9), 0, Y1, 0.08);
  H(lbl('BRIDGES', BLU), wn.fun ? wn.fun + 0.9 : T0(8) + 1.3, (wn.streets ?? T0(8) + 4.0) - 0.05, 0, Y1, 0.1);
  H(lbl('HI, NEIGHBOUR!', YEL), wn.bump ?? T0(9) + 1.5, T0(10), 0, Y1, 0.09);
  H(lbl('CITY VIEW', BLU), wn.city ? wn.city - 0.3 : T0(10) + 1.4, (wn.courts ?? T0(10) + 2.6) - 0.35, 0, Y1, 0.1);
  H(lbl('COURTYARD VIEW', YEL), (wn.courts ?? T0(10) + 2.6) - 0.3, T0(11), 0, Y1, 0.09);
  H(lbl('2 ROOF POOLS', BLU), wn.two2 ?? T0(11) + 1.2, T0(12), 0, Y1, 0.1);
  H(lbl('ZIP LINE!', YEL), wn.zip ?? T0(12) + 1.6, T0(13), 0, Y1, 0.1);
  H(lbl('LITTLE RED TILES', REDC), wn.tiles ?? T0(14) + 1.5, (wn.glue ?? T0(14) + 2.5) - 0.05, 0, Y1, 0.085);
  H(lbl('GLUE GAVE UP', REDC), wn.glue ?? T0(14) + 2.5, T0(15), 0, Y1, 0.09);
  H(lbl('1995', YEL), wn.y1995 ?? T0(15) + 0.6, T0(16), 0, Y1, 0.11);
  H(lbl('PAINTED RED', YEL), wn.painted ?? T0(15) + 2.6, T0(16), 0, Y2, 0.075);
  H(lbl('OPENED 1975', YEL), wn.y1975 ?? T0(16) + 1.6, T0(17), 0, Y1, 0.1);
  H(lbl('A CITY IN THE AIR'), wn.air ? wn.air - 0.6 : T0(16) + 3.8, T0(17), 0, Y2, 0.075);
  H(lbl('WALDEN 7'), T0(17) + 0.2, END + 1, 0, 1.3, 0.1);
  H(lbl('SANT JUST DESVERN', { color: '#ffe9c2' }), T0(17) + 0.5, END + 1, 0, 1.04, 0.07);
  H(lbl('near Barcelona · 1975', { color: '#ffe9c2' }), T0(17) + 0.9, T0(18), 0, 0.8, 0.06);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(18) + 0.6, END + 1, 0.42, -0.56, 0.085);
  const tSkid = T0(13) + 0.15, tHola = Math.min(T1(13) - 1.2, (wn.table ?? T0(13) + 2.4) - 0.3);
  const bubHola = kit.bubble(scene, 'Hola!', [0, 0, 0], 1); bubHola.visible = false;
  sfx.push({ t: tHola, type: 'ding' });

  // ---------------- master timeline ----------------
  const tGo = (wn.style ?? T0(12) + 3.2) - 1.6;
  let key = '';
  on(t => {
    setGolden(prog(t, T0(16) - 0.1, 1.6));
    slab.visible = t >= T0(1) && t < T0(3); slab.scale.y = Math.max(0.01, prog(t, T0(1) + 0.15, 2.6, ease.out));
    // building pose (only when something changes)
    const anim1 = t >= tA && t < tA + 3.3, anim2 = t >= tHollow && t < tHollow + 2.2;
    const tileStage = t >= T0(14) - 0.6 && t < T0(16);
    const k2 = [t < tA ? 'pre' : 'on', anim1 ? (t * 30 | 0) : 0, anim2 ? (t * 30 | 0) : 0, t >= tHollow + 2.2 ? 'hollow' : '', (prog(t, tDark, 1.4) * 40 | 0) * (t < tHollow + 2.2 ? 1 : 0)].join('|');
    if (k2 !== key) {
      key = k2; setVoxState(t); poseAtt(t);
      setCoreColor(t < tHollow + 2.2 ? prog(t, tDark, 1.4) : 0);
    }
    // tiles + paint + cradle
    const tPop = (wn.glue ?? T0(14) + 2.4) - 0.5;
    const tPaint0 = T0(15) + 0.2, tPaint1 = T1(15) + 0.3;
    const cradleY = lerp(4 * FH + FH + 0.2, 0.9, prog(t, tPaint0, tPaint1 - tPaint0, ease.inOut));
    tileM.visible = tileStage;
    if (tileStage) {
      TL.forEach((q, i) => { const v = VOX[q.n];
        let lx = q.lx, ly = q.ly, lz = -MW / 2 - 0.035, rx = 0, rz = 0, vis = true, dy = 0, dz = 0;
        const td = tPop + q.td * 2.6;
        if (q.pop && t >= td - 0.4) { const wob = t < td ? Math.sin((t - td) * 40) * 0.12 : 0; rz = wob;
          if (t >= td) { const s = t - td; dy = -0.5 * 9.8 * s * s * 0.7; dz = -1.6 * s; rx = s * 5; rz = s * 3; if (v.y + ly + dy < 0.08) { dy = 0.08 - v.y - ly; rx = Math.PI / 2; rz = 0; } } }
        if (t >= T0(15) && (!q.pop || t < td) && v.y + ly > cradleY - 0.3) vis = false;
        if (t >= T0(16) - 0.05) vis = false;
        const w = L2W(v, lx, ly + dy, lz + dz); _o.position.set(...w); _o.rotation.set(rx, v.r, rz); const s = vis ? 1 : 0; _o.scale.set(0.47 * s, 0.45 * s, 0.06 * s); _o.updateMatrix(); tileM.setMatrixAt(i, _o.matrix); });
      tileM.instanceMatrix.needsUpdate = true;
    }
    paints.forEach(pp => { const fr = t >= T0(15) && t < T0(16) + 6 ? clamp((pp.top - cradleY + 0.2) / MH) : (t >= T0(16) ? 0 : 0); pp.m.visible = fr > 0.001; pp.m.scale.y = Math.max(0.001, fr); });
    cradle.visible = t >= T0(14) && t < T0(16);
    if (cradle.visible) { const cy = t < T0(15) ? 4 * FH + FH + 0.2 : cradleY; const b = bend(CRX, cy, 0); cradle.position.set(CRX, cy, wallZ - 0.75); cradle.rotation.y = -Math.atan(2 * KB * CRX);
      ropes.forEach(r => { const top = 13 * FH; r.scale.y = top - cy; r.position.y = (top - cy) / 2; });
      painter.rotation.y = Math.PI / 2 + 0.3 * Math.sin(t * 6); roller.position.y = 0.9 + 0.4 * Math.sin(t * 9); painter.position.y = 0.18 + Math.abs(Math.sin(t * 9)) * 0.04; }
    // pools, room, balcony visibility
    pools.forEach(pl => (pl.g.visible = t >= tA + 3.0));
    room.visible = t >= tA + 2.0;
    balc.visible = t >= tA + 2.0;
    zipLine.visible = t >= T0(12) && t < T0(14);
  });

  // ---- Gus: zip line (S12-S13) and the ending (S18) ----
  const zipK = t => { if (t < tGo) return kStart; const u = clamp((t - tGo) / (tSkid - tGo)); return lerp(kStart, kEnd, u * u * (0.6 + 0.4 * u)); };
  const gusZip = t => { const k = zipK(t), p = zipAt(k); return p; };
  on(t => {
    let vis = false; unfold(); head.rotation.set(0, 0, 0); gus.rotation.set(0, 0, 0); pulley.visible = false; bubHola.visible = false;
    const dirY = Math.atan2(-(ZE.z - ZS.z), ZE.x - ZS.x);   // face along the line (toward the table)
    family.forEach(p => { p.rotation.y = p.userData.ry; });
    plates.forEach(m => m.position.copy(m.userData.p0));
    if (t >= T0(12) && t < T0(14)) {
      vis = true; gus.scale.setScalar(GS);
      const bridgeTop = V3(...L2W(P(12, 7, 11), -C / 2, 0, 0));
      if (t < tGo) {           // on the launch bridge: hop up and clip on
        const hop = prog(t, tGo - 0.9, 0.6, ease.out), lp = zipAt(kStart);
        const base = V3(lerp(bridgeTop.x, lp.x, 0), bridgeTop.y, lp.z);
        gus.position.copy(base).lerp(lp.clone().add(V3(0, -0.75 - 1.0 * GS, 0)), hop);
        gus.position.y += Math.abs(Math.sin(t * 7)) * 0.08 * (1 - hop);
        gus.rotation.y = dirY; if (hop > 0.05 && hop < 0.95) gus.userData.flap(t, true);
        pulley.visible = hop > 0.6; pulley.position.copy(lp);
      } else if (t < tSkid) { // whoosh down the line, wings up
        const p = gusZip(t); pulley.visible = true; pulley.position.copy(p);
        gus.position.copy(p).add(V3(0, -0.75 - 1.0 * GS, 0)); gus.rotation.y = dirY; gus.rotation.z = -0.25;
        wingPivots.forEach(c => (c.rotation.x = -1.25 * c.userData.side));
        head.rotation.z = 0.2;
      } else {                 // drop onto the table and skid
        const tbl = B2W(0, 1.06, 1.5), from = zipAt(kEnd).add(V3(0, -0.75 - 1.0 * GS, 0));
        const k = prog(t, tSkid, 0.25, ease.in), sk = prog(t, tSkid + 0.2, 0.7, ease.out);
        const dirv = V3(Math.cos(dirY), 0, -Math.sin(dirY));
        gus.position.copy(from).lerp(tbl.clone().addScaledVector(dirv, -0.9), k).addScaledVector(dirv, 0.9 * sk);
        gus.rotation.y = dirY + 0.5 * sk; gus.rotation.z = -0.15 * (1 - sk);
        if (sk < 0.98) wingPivots.forEach(c => (c.rotation.x = lerp(-1.2, -0.4, sk) * c.userData.side)); else fold();
        pulley.visible = t < tSkid + 0.3; pulley.position.copy(zipAt(kEnd));
        // plates rattle, family turns to look
        const jig = t < tSkid + 1.1 ? Math.max(0, 1 - (t - tSkid - 0.2) / 0.9) : 0;
        plates.forEach((m, n) => { m.position.set(m.userData.p0.x + 0.07 * jig * Math.sin(t * 40 + n), m.userData.p0.y + 0.06 * jig * Math.abs(Math.sin(t * 33 + n * 2)), m.userData.p0.z); });
        const look = prog(t, tSkid + 0.3, 0.5);
        family.forEach((p, n) => { p.rotation.y = p.userData.ry + (n === 2 ? 0 : (n ? 0.5 : -0.5)) * look; p.position.y = -0.15 + (look > 0 && look < 1 ? 0.15 * Math.sin(look * Math.PI) : 0); });
        if (t >= tHola) { head.rotation.y = 0.5; head.rotation.z = 0.15 * Math.sin(t * 6); }
        if (t >= tHola && t < T0(14)) { bubHola.visible = true; const k3 = ease.back(clamp((t - tHola) / 0.3)); const hp = gus.position.clone().add(V3(0, 1.7 * GS + 0.3, 0)); bubHola.position.copy(hp); const b = bubHola.userData.baseScale; bubHola.scale.set(b.x * 0.9 * k3, b.y * 0.9 * k3, 1); }
      }
    } else if (t >= T0(18) - 0.01) {
      vis = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(18), 0.6, ease.out);
      gus.position.copy(GUSF).add(V3(0, 1.8 * (1 - land), 0));
      if (land < 0.98) gus.userData.flap(t, true); else fold();
      const a = endA(t);
      gus.rotation.y = Math.PI / 2 - a + 1.12;
      head.rotation.y = -0.4 - 0.1 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.03 * (land >= 0.98);
    }
    gus.visible = vis;
  });
  sfx.push({ t: tGo, type: 'whoosh' }, { t: tSkid + 0.1, type: 'thud' });

  // ---------------- camera ----------------
  const { Director } = anim;
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }));
  dir.post.push((t, cam) => { cam.rotateY(0.003 * Math.sin(t * 4.7) + 0.002 * Math.sin(t * 11.3)); cam.rotateX(0.0025 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const onn = t >= h.a && t < h.b;
    if (!onn) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35)));
  }));
  const endA = t => lerp(-0.75, -0.02, clamp((t - T0(18)) / D(18)));
  const polar = (a, r, y, c = [0, 0, 2]) => [c[0] + Math.sin(a) * r, y, c[2] + Math.cos(a) * r];
  // courtyard centres (bent)
  const holeC = (h, f = 0) => { const [i0, i1, j0, j1] = HOLES[h]; const x = (gx(i0) + gx(i1)) / 2, z = (gz(j0) + gz(j1)) / 2; return bend(x, f, z); };
  const cA = holeC(HA), cB = holeC(HB);
  const pl2 = pools[1], pl1 = pools[0];
  dir
    // S0 hook: fast low run along the south road, cubes raining on the plot ahead
    .follow(0, (t, u) => { const x = -235 + 192 * (u * 0.8 + 0.2 * (1 - (1 - u) * (1 - u))), r = ease.smooth(clamp((u - 0.6) / 0.4)), q = ease.smooth(clamp((u - 0.5) / 0.5)); return { pos: [x, 3.0 + 9 * r + 0.1 * Math.sin(u * 14), RS + 3], look: [lerp(x + 9, 0, q), lerp(4.5, 12, q), lerp(RS + 16, 0, q)] }; }, { fov: 60 })
    // S1 slab rises
    .follow(T0(1), (t, u) => ({ pos: [lerp(58, 34, u), lerp(6, 24, u), lerp(-66, -58, u)], look: [lerp(10, 0, u), lerp(10, 26, u), 2] }), { fov: 62 })
    // S2 inside the corridor
    .follow(T0(2), (t, u) => { const x = lerp(-28, 6, u); return { pos: [x, 1.65, -900 + 0.3 * Math.sin(u * 3)], look: [x + 9, 1.35, -900.2] }; }, { fov: 72 })
    // S3 the cube drops beside a person
    .follow(T0(3), (t, u) => { const a = lerp(2.4, 3.9, u); return { pos: [-8 + Math.sin(a) * 8.5, lerp(2.0, 3.6, u), -14 + Math.cos(a) * 8.5], look: [-8, lerp(3.4, 1.6, u), -14] }; }, { fov: 60 })
    // S4 slide along the row of flats
    .follow(T0(4), (t, u) => { const k = ease.out(clamp((t - T0(4) - 0.6) / (comboT[3] + 0.6 - T0(4))));
      return { pos: [lerp(-7, 7, u), lerp(4, 13, k), lerp(-25, -36, k)], look: [lerp(-7, -1, k), lerp(1.6, 1.0, k), lerp(-13, -8, k)] }; }, { fov: 60 })
    // S5 towers assemble: aerial orbit
    .follow(T0(5), (t, u) => ({ pos: polar(lerp(-2.7, -1.55, u), lerp(118, 96, u), lerp(30, 64, u)), look: [0, lerp(10, 22, u), 2] }), { fov: 58 })
    // S6 high above: the middle goes dark
    .follow(T0(6), (t, u) => ({ pos: [lerp(-48, -6, u), lerp(112, 100, u), lerp(-66, -50, u)], look: [lerp(-8, 2, u), 30, lerp(-2, 4, u)] }), { fov: 56 })
    // S7 core lifts away, light pours in
    .follow(T0(7), (t, u) => ({ pos: [lerp(58, 44, u), lerp(86, 78, u), lerp(-62, -52, u)], look: [lerp(4, -2, u), lerp(34, 22, u), 4] }), { fov: 58 })
    // S8 rise up through courtyard A as bridges shoot across
    .follow(T0(8), (t, u) => { const y = lerp(4, 44, ease.inOut(u)); return { pos: [cA[0] + 1.2 * Math.sin(u * 3), y, cA[2] - 2.6], look: [cA[0] + 2.5 * Math.sin(u * 2.4 + 0.5), y + lerp(5, -3, u), cA[2] + 14] }; }, { fov: 66 })
    // S9 courtyard B: neighbours meet on the bridges
    .follow(T0(9), (t, u) => ({ pos: [cB[0] + lerp(-3.2, 3.2, u), lerp(24, 20.5, u), cB[2] + lerp(1.5, -0.5, u)], look: [cB[0] + lerp(1.8, -1.8, u), lerp(19.4, 19.9, u), cB[2] - 6] }), { fov: 64 })
    // S10 inside a flat: city one way, courtyard the other
    .follow(T0(10), (t, u) => { const a = lerp(-0.3, Math.PI + 0.3, ease.smooth(clamp((u - 0.32) / 0.36))) + 0.25 * (u - 0.5); const p = roomP(0.45 * Math.sin(u * 5), 1.55, lerp(0.9, -0.9, u)); const l = roomP(Math.sin(a) * 4, 1.25, -Math.cos(a) * 4); return { pos: p.toArray(), look: l.toArray() }; }, { fov: 78 })
    // S11 skim the roofs to the pools
    .follow(T0(11), (t, u) => { const a = V3(pl2.cx, pl2.y, pl2.cz), b = V3(pl1.cx, pl1.y, pl1.cz); const m = a.clone().lerp(b, u); return { pos: [m.x - 3, m.y + lerp(13, 9, u), m.z - lerp(14, 11, u)], look: [m.x + 2, m.y, m.z + 1.5] }; }, { fov: 62 })
    // S12-S13 follow Gus down the zip line onto the table
    .follow(T0(12), (t, u) => { const g = gus.visible && t < T0(14) ? gus.position : zipAt(kStart); const endK = prog(t, tSkid - 0.3, 1.2, ease.inOut);
      const f = V3(g.x + 2.5, g.y + lerp(2.6, 0.9, prog(t, tGo - 0.5, 1.0)), Math.max(g.z - 3.4, BA[2] + 3.6)).lerp(V3(BA[0] + 2.6, BA[1] + 2.8, BA[2] + 5.2), endK);
      const l = V3(g.x, g.y + 0.2, g.z).lerp(B2W(-0.2, 1.3, 1.6), endK);
      return { pos: f.toArray(), look: l.toArray() }; }, { fov: 60 })
    // S14-S15 close on the tiled wall, then ride down with the painters
    .follow(T0(14), (t, u) => { const cy = t < T0(15) ? lerp(9, 13, clamp((t - T0(14)) / D(14))) : lerp(4 * FH + FH + 0.2, 0.9, prog(t, T0(15) + 0.2, T1(15) + 0.1 - T0(15), ease.inOut)) + 1.6;
      const x = t < T0(15) ? lerp(-5, 15, clamp((t - T0(14)) / D(14))) : lerp(15, 4, clamp((t - T0(15)) / D(15)));
      return { pos: [x, Math.max(2.0, cy), wallZ - 7.2], look: [CRX + (t < T0(15) ? lerp(-3, 2, clamp((t - T0(14)) / D(14))) : 0), Math.max(1.6, cy - 0.8), wallZ] }; }, { fov: 60 })
    // S16 golden hour: rise up the whole cluster
    .follow(T0(16), (t, u) => ({ pos: [lerp(-46, 6, u), lerp(4, 66, ease.inOut(u)), lerp(-64, -84, u)], look: [lerp(-6, 2, u), lerp(20, 28, u), 2] }), { fov: 60 })
    // S17 hero orbit
    .follow(T0(17), (t, u) => ({ pos: polar(lerp(-1.3, 0.45, u), lerp(128, 112, u), lerp(64, 74, u), [0, 0, 2]).map((v, i) => (i === 2 ? -Math.abs(v) : v)), look: [0, 20, 2] }), { fov: 56 })
    // S18 Gus on the pool roof, camera gliding alongside
    .follow(T0(18), (t, u) => { const a = endA(t), d = lerp(10.6, 10.0, u), cy = GUSF.y + 0.7 * GSF;
      return { pos: [GUSF.x + Math.sin(a) * d, cy + 0.9, GUSF.z - Math.cos(a) * d], look: [GUSF.x, cy + 0.2 * d - 0.1, GUSF.z] }; }, { fov: 34 });

  dir.punch([wn.n446, wn.slab, wn.rush, wn.cube, wn.n30, wn.four, wn.n18, wn.dark, wn.sky, wn.streets, wn.bump, wn.two2, tSkid, tHola, wn.glue, wn.y1995, wn.y1975, T0(17) + 0.2]
    .filter(x => x != null).map(t => ({ t, amount: 5 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera sanity checks (debug output to stderr) ----------------
  {
    const bad = [];
    const inVox = (c, v, m) => { const dx = c.x - v.x, dz = c.z - v.z, cs = Math.cos(v.r), sn = Math.sin(v.r); const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs; return Math.abs(lx) < MW / 2 + m && Math.abs(lz) < MW / 2 + m && c.y > v.y - 0.2 && c.y < v.y + FH + 0.3; };
    for (let t = 0.05; t < END; t += 0.1) {
      updaters.forEach(f => f(t)); dir.apply(t);
      const c = camera.position; let why = '';
      if (c.y < 0.6 && !corr.visible) why = 'ground';
      if (!corr.visible) for (const [x0, x1, z0, z1, y0, y1] of solids) if (c.x > x0 - 0.5 && c.x < x1 + 0.5 && c.z > z0 - 0.5 && c.z < z1 + 0.5 && c.y > y0 - 0.3 && c.y < y1 + 0.5) why = 'city/factory';
      if (!why && t >= tA) { const inRoom = t >= T0(10) && t < T0(11);
        for (const n of VOXSOLID) { const v = VOX[n]; if (v.core && t >= T0(8)) continue; if (inVox(c, v, inRoom ? 0.2 : 1.15)) { why = `vox(${v.i},${v.j},${v.f})`; break; } }
        for (const b of BR) if (b.g.visible) { const dx = c.x - b.A[0], dz = c.z - b.A[2], ang = -b.g.rotation.y, cs = Math.cos(ang), sn = Math.sin(ang); const lx = dx * cs + dz * sn, lz = -dx * sn + dz * cs; if (lx > -0.3 && lx < b.len + 0.3 && Math.abs(lz) < 1.5 && c.y > b.A[1] - 0.9 && c.y < b.A[1] + 1.4) why = 'bridge'; }
      }
      if (!why && slab.visible && Math.abs(c.x) < 33.5 && Math.abs(c.z - 2) < 7 && c.y < 44 * slab.scale.y + 0.5) why = 'slab';
      if (!why) for (const tr of [...trees, ...cyp]) if (Math.hypot(c.x - tr.position.x, c.z - tr.position.z) < 2.6 && c.y < 6) why = 'tree';
      if (why) bad.push(`${t.toFixed(1)}:${why}`);
    }
    console.error(`walden: ${VOX.length} voxels, towers ${towers.map(T => T.cells.length).join(',')}, bridges ${BR.length}`);
    if (bad.length) console.error('walden: camera inside geometry at ' + bad.join(' '));
    else console.error('walden: camera path clear');
    const body0 = gus.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.5);
    for (const t of [T0(18) + 0.7, T0(18) + 2, END - 0.05]) {
      updaters.forEach(f => f(t)); dir.apply(t);
      const f0 = camera.fov; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f0 / 2)) / camera.aspect)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); gus.updateMatrixWorld(true);
      const pts = [], pa = body0.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(pa, i).applyMatrix4(body0.matrixWorld).project(camera));
      const bx = pts.map(p => p.x);
      const legs = gus.children.filter(ch => ch.isMesh && ch.geometry.type === 'CylinderGeometry').map(l => new THREE.Vector3(0, -0.15, 0).applyMatrix4(l.matrixWorld).project(camera));
      const bc = body0.getWorldPosition(new THREE.Vector3()).project(camera);
      const hd = head.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.27); const hp = hd.getWorldPosition(new THREE.Vector3()); hp.y += 0.27 * GSF * 1.05; const ht = hp.project(camera);
      const fwd = new THREE.Vector3(1, 0, 0).applyQuaternion(gus.quaternion), toCam = camera.position.clone().sub(gus.position).setY(0).normalize();
      camera.fov = f0; camera.updateProjectionMatrix();
      console.error(`walden ending t=${t.toFixed(2)}: bodyWidth=${((Math.max(...bx) - Math.min(...bx)) / 2 * 100).toFixed(1)}% bodyCentreY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTop=${((1 - ht.y) / 2 * 100).toFixed(1)}% feetY=${((1 - Math.min(...legs.map(p => p.y))) / 2 * 100).toFixed(1)}% turn=${(Math.acos(clamp(fwd.setY(0).normalize().dot(toCam), -1, 1)) * 180 / Math.PI).toFixed(0)}deg`);
    }
    key = '';
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
