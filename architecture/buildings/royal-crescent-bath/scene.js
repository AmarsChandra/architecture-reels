// Royal Crescent, Bath — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. The crescent opens to the south (+Z) over the lawn; the ha-ha runs east-west at z = HAZ.
import { A, B, GH, CH, TOPY, HAZ, LEN, frame, placeMatrix, placeObj, ashlarTex, grassTex, cobbleTex, mergedBoxes, terraces, sheep, cow } from './lib.js';

const DEBUG = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const tw = (re, i, fb) => { const w = W.find(x => x.s >= T0(i) - 0.05 && x.s < T1(i) && re.test(x.w)); return w ? w.s : fb; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showAt = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const Bub = (text, h) => { const s = kit.bubble(scene, text, [0, 0, 0], h); s.visible = false; return s; };

  const HONEY = new THREE.Color(0xe6c48a), PALE = new THREE.Color(0xdcd9d2), HONEY_D = new THREE.Color(0xd4ad72), PALE_D = new THREE.Color(0xc9c5bc);
  const NSEG = 114, SW = LEN / NSEG, NH = 30, HW = LEN / NH;

  // ---------------- ground, ha-ha, park ----------------
  const gTex = grassTex();
  const grassM = new THREE.MeshStandardMaterial({ color: 0x9cc77a, roughness: 0.95, map: gTex });
  const gN = new THREE.Mesh(new THREE.PlaneGeometry(3000, 1500 + HAZ), grassM); gN.rotation.x = -Math.PI / 2; gN.position.set(0, 0, (HAZ - 1500) / 2); gN.receiveShadow = true; scene.add(gN);
  const gS = new THREE.Mesh(new THREE.PlaneGeometry(3000, 1500), grassM); gS.rotation.x = -Math.PI / 2; gS.position.set(0, 0, HAZ + 5 + 750); gS.receiveShadow = true; scene.add(gS);
  kit.box(scene, [3000, 0.2, 2.6], 0x5f8a48, [0, -2.2, HAZ + 1.3]);                       // ditch bottom
  const slope = new THREE.Mesh(new THREE.PlaneGeometry(3000, Math.hypot(2.5, 2)), grassM); slope.rotation.x = -Math.PI / 2 + Math.atan2(2, 2.5); slope.position.set(0, -1, HAZ + 3.75); slope.receiveShadow = true; scene.add(slope);
  const wallTex = ashlarTex(false); wallTex.repeat.set(900, 0.5);
  kit.box(scene, [3000, 2.22, 0.7], 0, [0, -2.2, HAZ - 0.7], { material: new THREE.MeshStandardMaterial({ color: 0xead6aa, map: wallTex, roughness: 0.9 }) });
  const cover = kit.box(scene, [3000, 2.3, 5.2], 0, [0, -2.3, HAZ + 2.5], { material: grassM });   // hides the ditch until S10
  // distant hills
  for (const [x, z, r, h] of [[-700, -900, 500, 140], [300, -1000, 600, 180], [900, -600, 420, 120], [-900, 500, 500, 110], [600, 900, 520, 130], [-200, 1100, 600, 150]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10), kit.mat(0x9bbf80)); m.scale.set(r, h, r * 0.7); m.position.set(x, -10, z); scene.add(m);
  }
  // Bath around the crescent: honey terraces
  terraces(scene, [[-200, -260, 200, -88], [96, -80, 260, 30], [-260, -80, -96, 30], [-300, 175, 300, 330], [160, 40, 300, 175], [-300, 40, -160, 175]], 5);
  // park trees (keep the hook avenue, the ha-ha shot and the reveal corridor free)
  const rT = rng(21);
  for (let n = 0; n < 320; n++) {
    const x = -150 + rT() * 300, z = HAZ + 12 + rT() * 120;
    if (x > -8 && x < 70 && z < 110) continue;
    if (Math.abs(x) < 14) continue;
    if (Math.abs(x + 24) < 9) continue;
    kit.tree(scene, [x, 0, z], 1.3 + rT() * 1.4);
  }
  // hook avenue: trees lining the glide path
  const P0 = new THREE.Vector3(-34, 0, 104), P1 = new THREE.Vector3(-10, 0, 6);
  for (let n = 0; n < 16; n++) {
    const u = n / 15, p = P0.clone().lerp(P1, u * 0.62), side = n % 2 ? 1 : -1;
    if (Math.abs(p.z - HAZ - 2.5) < 4) continue;
    kit.tree(scene, [p.x + side * (4.5 + (n % 3)), 0, p.z], 1.6 + (n % 3) * 0.3);
  }
  // park walkers
  const walkers = [];
  for (let n = 0; n < 40; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), x0: -60 + ((n * 47) % 120), z: HAZ + 14 + ((n * 29) % 70), v: (n % 2 ? 1 : -1) * (1.1 + (n % 4) * 0.25) });
  const hookCrowd = [];
  for (let n = 0; n < 90; n++) { const u = 0.04 + (n / 90) * 1.15, p = P0.clone().lerp(P1, u); hookCrowd.push({ p: kit.person(scene, [0, 0, 0]), x: p.x + (n % 2 ? 1 : -1) * (2.3 + (n % 5) * 0.7), z: p.z, v: n % 3 ? 1.2 : -1.0 }); }

  // ---------------- the facade (instanced; bends with k) ----------------
  const fac = new THREE.Group(); scene.add(fac);
  const ash = ashlarTex(false); ash.repeat.set(1, 5);
  const rus = ashlarTex(true); rus.repeat.set(1, 3);
  const wallM = new THREE.MeshStandardMaterial({ color: PALE.clone(), map: ash, roughness: 0.85 });
  const gndM = new THREE.MeshStandardMaterial({ color: PALE_D.clone(), map: rus, roughness: 0.9 });
  const trimM = new THREE.MeshStandardMaterial({ color: PALE.clone(), roughness: 0.8 });
  const colM = new THREE.MeshStandardMaterial({ color: PALE.clone(), roughness: 0.7 });
  const glassM = kit.mat(0x3d4a58, { roughness: 0.3 }), doorM = kit.mat(0x26302a);
  const IM = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; fac.add(m); return m; };
  const imWall = IM(new THREE.BoxGeometry(1, 1, 1), wallM, NSEG), imGnd = IM(new THREE.BoxGeometry(1, 1, 1), gndM, NSEG);
  const imEnt = IM(new THREE.BoxGeometry(1, 1, 1), trimM, NSEG), imPar = IM(new THREE.BoxGeometry(1, 1, 1), trimM, NSEG);
  const imWinU = IM(new THREE.BoxGeometry(1, 1, 1), glassM, NSEG * 2), imWinG = IM(new THREE.BoxGeometry(1, 1, 1), glassM, NSEG);
  const cols = new THREE.Group(); scene.add(cols);
  const IMc = (geo, n) => { const m = new THREE.InstancedMesh(geo, colM, n); m.castShadow = true; m.frustumCulled = false; cols.add(m); return m; };
  const imCol = IMc(new THREE.CylinderGeometry(0.34, 0.38, 1, 10), NSEG), imCap = IMc(new THREE.BoxGeometry(1, 1, 1), NSEG), imBase = IMc(new THREE.BoxGeometry(1, 1, 1), NSEG);
  const M4 = new THREE.Matrix4();
  let lastK = -1;
  function layoutFacade(k) {
    if (Math.abs(k - lastK) < 1e-4) return; lastK = k;
    for (let i = 0; i < NSEG; i++) {
      const s = (i + 0.5) * SW, w = SW * 1.04;
      imWall.setMatrixAt(i, placeMatrix(M4, s, 0, GH + CH / 2, -0.1, k, w, CH, 0.8));
      imGnd.setMatrixAt(i, placeMatrix(M4, s, 0, GH / 2, 0.05, k, w, GH, 1.0));
      imEnt.setMatrixAt(i, placeMatrix(M4, s, 0, GH + CH + 0.9, 0.35, k, w * 1.02, 1.8, 1.6));
      imPar.setMatrixAt(i, placeMatrix(M4, s, 0, GH + CH + 2.3, 0.3, k, w, 1.0, 0.5));
      imWinU.setMatrixAt(2 * i, placeMatrix(M4, s, SW / 2, GH + 2.8, 0.33, k, 0.62, 2.4, 0.1));
      imWinU.setMatrixAt(2 * i + 1, placeMatrix(M4, s, SW / 2, GH + 7.0, 0.33, k, 0.62, 1.6, 0.1));
      const door = i % 4 === 1;
      imWinG.setMatrixAt(i, placeMatrix(M4, s, 0, door ? 1.35 : 2.4, 0.58, k, door ? 0.9 : 0.62, door ? 2.7 : 1.6, 0.1));
    }
    [imWall, imGnd, imEnt, imPar, imWinU, imWinG].forEach(m => (m.instanceMatrix.needsUpdate = true));
  }
  function layoutColumns(k, t, t0) {
    for (let i = 0; i < NSEG; i++) {
      const s = (i + 0.5) * SW, g = t0 == null ? 1 : prog(t, t0 + (i / NSEG) * 2.6, 0.35, ease.back), sy = Math.max(0.001, g);
      imCol.setMatrixAt(i, placeMatrix(M4, s, 0, GH + 0.4 + (CH - 0.8) * sy / 2, 0.75, k, 1, (CH - 0.8) * sy, 1));
      imCap.setMatrixAt(i, placeMatrix(M4, s, 0, GH + 0.4 + (CH - 0.8) * sy + 0.2, 0.75, k, 0.95 * Math.min(1, sy * 1.2), 0.4, 0.95));
      imBase.setMatrixAt(i, placeMatrix(M4, s, 0, GH + 0.2, 0.75, k, 0.9 * Math.min(1, sy * 2), 0.4, 0.9));
    }
    [imCol, imCap, imBase].forEach(m => (m.instanceMatrix.needsUpdate = true));
  }

  // ---------------- houses behind (each buyer's own) ----------------
  const rH = rng(1767);
  const backCols = [0xd8c39a, 0xcdb28a, 0xe0d0b0, 0xc9b9a0, 0xe7ddc9, 0xbfa883, 0xd9cdb8];
  const roofCols = [0x5f646c, 0x6e6a66, 0x55585e, 0x7a6a5c];
  const houses = [];
  for (let i = 0; i < NH; i++) {
    const g = new THREE.Group(); scene.add(g);
    const w = HW * 0.98, h = 11 + rH() * 9, d = 8 + rH() * 8;
    const blk = new THREE.Group(); g.add(blk);
    kit.box(blk, [w, h, d], backCols[Math.floor(rH() * backCols.length)], [0, 0, -(d / 2 + 0.45)]);
    const roof = kit.box(blk, [w * 1.01, 1.2 + rH() * 1.6, d * (0.6 + rH() * 0.4)], roofCols[i % 4], [0, h, -(d / 2 + 0.45)]);
    if (rH() < 0.7) kit.box(blk, [0.9, 2.2, 1.6], 0xb59c7a, [(rH() - 0.5) * w * 0.6, h, -0.9]);       // chimney stack
    const wins = [];
    const nw = 3 + Math.floor(rH() * 5);
    for (let n = 0; n < nw; n++) {
      const ww = 0.5 + rH() * 0.9, wh = 0.8 + rH() * 1.6, y = 1.5 + rH() * (h - 3.5), a = (rH() - 0.5) * (w - 1.4);
      const m = kit.box(g, [ww, wh, 0.12], 0x3d4a58, [a, y, -(d + 0.47)]); m.userData.y0 = m.position.y; m.userData.a0 = a; wins.push(m);
    }
    const exts = [];
    const ne = 1 + Math.floor(rH() * 2.2);
    for (let n = 0; n < ne; n++) {
      const ew = w * (0.35 + rH() * 0.55), eh = 3 + rH() * 7, ed = 2.5 + rH() * 4;
      const m = kit.box(g, [ew, eh, ed], backCols[Math.floor(rH() * backCols.length)], [(rH() - 0.5) * (w - ew), 0, -(d + 0.45 + ed / 2)]);
      m.visible = false; exts.push(m);
    }
    houses.push({ g, blk, wins, exts, h, d, s: (i + 0.5) * HW, ph: rH() * 6 });
  }

  // naive version: six complete, separate houses (S1-S2)
  const naive = [];
  for (let j = 0; j < 6; j++) {
    const g = new THREE.Group(); scene.add(g);
    const w = HW * 0.9, h = 10 + (j % 3) * 1.5;
    kit.box(g, [w, h, 12], [0xe3d3b0, 0xd9c6a0, 0xe8dcc4][j % 3], [0, 0, -6]);
    const r = kit.box(g, [w * 1.02, 2.6, 2.6], 0x6a6f77, [0, h - 1.3, -6], {}); r.rotation.x = Math.PI / 4; r.scale.z = 3.3;
    for (let f = 0; f < 3; f++) for (const a of [-1.3, 0, 1.3]) kit.box(g, [0.7, 1.4, 0.1], 0x3d4a58, [a, 1.2 + f * 3.1, 0.02]);
    kit.box(g, [1.0, 2.4, 0.12], 0x26302a, [0, 0, 0.04]);
    naive.push(g); g.visible = false;
  }
  const naiveS = j => (j + 1.5) * HW * 1.05;

  // plot outlines (S0): corner stakes + ground strings
  const plots = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xff7a3d, { emissive: 0xff7a3d, emissiveIntensity: 0.25 }), NH * 8);
  plots.frustumCulled = false; scene.add(plots);
  function layoutPlots(t) {
    for (let i = 0; i < NH; i++) {
      const s = (i + 0.5) * HW, g = Math.max(0.001, prog(t, 0.9 + i * 0.075, 0.35, ease.back));
      let n = i * 8;
      for (const a of [-HW / 2 + 0.2, HW / 2 - 0.2]) for (const off of [0, -14]) plots.setMatrixAt(n++, placeMatrix(M4, s, a, 1.6 * g, off, 0, 0.18, 3.2 * g, 0.18));
      plots.setMatrixAt(n++, placeMatrix(M4, s, 0, 0.06, 0, 0, HW * g, 0.12, 0.12));
      plots.setMatrixAt(n++, placeMatrix(M4, s, 0, 0.06, -14, 0, HW * g, 0.12, 0.12));
      plots.setMatrixAt(n++, placeMatrix(M4, s, -HW / 2 + 0.2, 0.06, -7, 0, 0.12, 0.12, 14 * g));
      plots.setMatrixAt(n++, placeMatrix(M4, s, HW / 2 - 0.2, 0.06, -7, 0, 0.12, 0.12, 14 * g));
    }
    plots.instanceMatrix.needsUpdate = true;
  }

  // coins + buyers (S2)
  const coins = [];
  const CP = frame(naiveS(3), 0); const CX = CP.x + 4, CZ = CP.z + 13;
  for (let n = 0; n < 22; n++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.22, 16), kit.mat(0xf2c14e, { metalness: 0.4, roughness: 0.4 })); c.castShadow = true; scene.add(c); c.visible = false; coins.push(c); }
  const buyers = [0, 1, 2].map(n => kit.person(scene, [CX - 5 + n * 1.6, 0, CZ + 2 + (n % 2)], 1));
  buyers.forEach(b => (b.visible = false));
  const bubSay = Bub('We want a say!', 1.3);

  // sold slices (S4) + walking buyers
  const sliceCols = [0xff7a3d, 0x3fb8a8, 0x9b7fd1, 0xf2c14e, 0x4f8fd6];
  const slices = [], sliceBuyers = [];
  for (let i = 0; i < NH; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(HW * 0.94, 14.5, 0.3), new THREE.MeshStandardMaterial({ color: sliceCols[i % 5], transparent: true, opacity: 0.55, emissive: sliceCols[i % 5], emissiveIntensity: 0.25 }));
    placeObj(m, (i + 0.5) * HW, 0, 8.2, 1.4, 0); m.visible = false; scene.add(m); slices.push(m);
    const p = kit.person(scene, [0, 0, 0]); p.visible = false; sliceBuyers.push(p);
  }
  // scanner (S6)
  const scan = new THREE.Mesh(new THREE.BoxGeometry(0.5, 17, 0.4), new THREE.MeshStandardMaterial({ color: 0x5dff9a, emissive: 0x3dff80, emissiveIntensity: 1.2, transparent: true, opacity: 0.7 }));
  scene.add(scan); scan.visible = false;

  // road + pavement in front of the bent crescent
  function ribbon(o0, o1, y, mat, segs = 160) {
    const pos = [], idx = [];
    for (let n = 0; n <= segs; n++) { const s = -6 + (LEN + 12) * n / segs, f = frame(clamp(s, 0, LEN), 1), c = Math.cos(f.ang), sn = Math.sin(f.ang);
      const ex = s < 0 ? s : s > LEN ? s - LEN : 0;   // short straight extensions at the ends
      for (const o of [o0, o1]) pos.push(f.x + ex * c + o * sn, y, f.z - ex * sn + o * c); }
    for (let n = 0; n < segs; n++) { const a = 2 * n; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    if (g.attributes.normal.array[1] < 0) { idx.reverse(); g.setIndex(idx); g.computeVertexNormals(); }
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
  }
  const cob = cobbleTex(); cob.repeat.set(4, 4);
  const road = ribbon(4.2, 12.5, 0.04, new THREE.MeshStandardMaterial({ color: 0x9a9690, roughness: 0.95 }));
  const pave = ribbon(1.0, 4.2, 0.08, new THREE.MeshStandardMaterial({ color: 0xd8cdb6, roughness: 0.9 }));
  const kerb = ribbon(12.5, 13.3, 0.1, new THREE.MeshStandardMaterial({ color: 0xcfc6b2, roughness: 0.9 }));
  [road, pave, kerb].forEach(m => (m.visible = false));
  // UV-less ribbons: use a tinted material instead of texture
  const cars = [];
  for (let n = 0; n < 9; n++) { const dirn = n % 2 ? 1 : -1; cars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7]), dirn, s0: n * 17, off: dirn > 0 ? 9.8 : 6.8, v: 6 + (n % 3) }); }
  const tourists = [];
  for (let n = 0; n < 34; n++) tourists.push({ p: kit.person(scene, [0, 0, 0]), s0: (n * 13.7) % LEN, off: 2 + (n % 3) * 0.8, v: (n % 2 ? 1 : -1) * (1.0 + (n % 4) * 0.2) });
  const lawnPeople = [];
  for (let n = 0; n < 24; n++) lawnPeople.push({ p: kit.person(scene, [0, 0, 0]), x0: -40 + ((n * 31) % 80), z: 4 + ((n * 17) % 34), v: (n % 2 ? 1 : -1) * 0.9 });

  // fence (S9) and animals (S9-S10)
  const fence = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0x8a6a4a), 140); fence.frustumCulled = false; fence.castShadow = true; scene.add(fence);
  for (let n = 0; n < 136; n++) fence.setMatrixAt(n, M4.compose(new THREE.Vector3(-81 + n * 1.2, 1.1, HAZ + 4.5), new THREE.Quaternion(), new THREE.Vector3(0.18, 2.2, 0.18)));
  for (let n = 0; n < 4; n++) fence.setMatrixAt(136 + n, M4.compose(new THREE.Vector3(0, [0.7, 1.6, 0.7, 1.6][n], HAZ + 4.5 + (n < 2 ? 0.12 : -0.12)), new THREE.Quaternion(), new THREE.Vector3(164, 0.22, 0.08)));
  fence.instanceMatrix.needsUpdate = true; fence.visible = false;
  const animals = [];
  const rA = rng(9);
  for (let n = 0; n < 16; n++) {
    const isCow = n % 3 === 0, g = isCow ? cow(kit, scene) : sheep(kit, scene);
    animals.push({ g, x: -30 + n * 4.2 + rA() * 1.5, z0: HAZ + 13 + rA() * 16, stop: HAZ + 5.8 + (n % 4) * 1.1 + rA() * 0.5, v: 1.3 + rA() * 0.8, ph: rA() * 6, isCow });
  }

  // stone blocks flying in (S11)
  const blocks = [];
  for (let n = 0; n < 14; n++) { const b = kit.box(scene, [1.6, 0.8, 0.8], 0xe6c48a, [0, 0, 0], { center: true }); b.visible = false; blocks.push(b); }

  // Gus, his plinth, sparkles and his messy back
  const G = new THREE.Vector3(0, 0, -15);
  kit.box(scene, [1.4, 1.2, 1.4], 0xe0c08a, [G.x, 0, G.z]);
  kit.box(scene, [1.7, 0.2, 1.7], 0xd4b47e, [G.x, 1.1, G.z]);
  const gus = kit.pigeon(scene, 1.4); gus.visible = false;
  const mess = new THREE.Group(); gus.add(mess);
  const rG = rng(4);
  for (let n = 0; n < 16; n++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.42 + rG() * 0.25, 4), kit.mat([0x6f7785, 0x8d95a3, 0x5d6470][n % 3]));
    c.position.set(-0.75 + rG() * 0.75, 0.85 + rG() * 0.35, (rG() - 0.5) * 0.6); c.rotation.set((rG() - 0.5) * 2.2, rG() * 3, (rG() - 0.5) * 2.2 + 0.6); mess.add(c);
  }
  const sparkles = [];
  for (let n = 0; n < 5; n++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2b0, emissiveIntensity: 1.5 })); s.position.set(0.62 + (n % 2) * 0.15, 0.55 + n * 0.12, (n - 2) * 0.12); gus.add(s); sparkles.push(s); }
  const bubFront = Bub('Only the front counts!', 0.85);
  const bubNext = Bub('Next?', 1.3);

  // ---------------- HUD labels (placed in front of the camera, upper part of the frame) ----------------
  const hud = [];
  const HL = (text, fy, hf, opts) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.material.depthTest = false; s.visible = false; s.userData.hud = { fy, hf, asp: s.scale.x / s.scale.y }; hud.push(s); return s; };
  const lab = {
    l30: HL('30 HOUSES', 0.2, 0.05), noMoney: HL('NO MONEY TO FINISH', 0.2, 0.042),
    years: HL('YEARS OF CASH', 0.18, 0.045),
    front: HL('FRONT ONLY', 0.18, 0.05), slice: HL('SOLD BY THE SLICE', 0.18, 0.045), behind: HL('ANY HOUSE BEHIND', 0.18, 0.045),
    rule: HL('30 HOUSES · 1 FRONT', 0.18, 0.042), len: HL('≈ 150 M', 0.18, 0.06),
    fence: HL('FENCE = NO VIEW', 0.18, 0.045), haha: HL('HA-HA', 0.18, 0.065),
    stone: HL('BATH STONE', 0.18, 0.05), years2: HL('1767 – 1774', 0.18, 0.055),
    back: HL('THE BACK', 0.18, 0.05), norules: HL('NO RULES', 0.18, 0.05),
    qa: HL('QUEEN ANNE FRONT', 0.18, 0.042), ma: HL('MARY-ANNE BACK', 0.18, 0.042),
    y250: HL('250 YEARS', 0.18, 0.055),
    title: HL('ROYAL CRESCENT', 0.17, 0.065), sub: HL('Bath · 1767–1774', 0.26, 0.035),
  };
  const counts = [10, 25, 40, 55, 70, 85, 100, 114].map(v => HL(v === 114 ? '114 COLUMNS' : String(v), 0.18, 0.055));
  const _f = new THREE.Vector3(), _u = new THREE.Vector3();
  function placeHud(t) {
    camera.updateMatrixWorld(); camera.getWorldDirection(_f); _u.setFromMatrixColumn(camera.matrixWorld, 1);
    const Dd = 8, th = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 16 / 9, fh = 2 * Dd * th;
    for (const s of hud) {
      if (!s.visible) continue;
      const U = s.userData.hud, k = U.k ?? 1;
      s.position.copy(camera.position).addScaledVector(_f, Dd).addScaledVector(_u, (0.5 - U.fy) * fh);
      const h = U.hf * fh * Math.max(0.001, k); s.scale.set(h * U.asp, h, 1);
    }
  }
  const hudShow = (s, t, a, b) => { s.visible = t >= a && t < b; s.userData.hud.k = s.visible ? prog(t, a, 0.4, ease.back) : 0; };

  // ---------------- timeline ----------------
  const bendK = t => prog(t, T0(7) + 0.7, D(7) - 1.1, ease.inOut);
  const tThirty = tw(/30|thirty/i, 0, 0.6), tMoney = tw(/money|afford|finish/i, 0, 3.0);
  const t150 = tw(/150|fifty|hundred/i, 7, T0(7) + 3.5), t114 = tw(/114|hundred/i, 8, T0(8) + 1.0);
  const t1767 = tw(/1767|seventeen/i, 11, T0(11) + 3.0), tMary = tw(/mary/i, 14, T0(14) + 1.6), t250 = tw(/250|fifty|hundred/i, 16, T0(16) + 1.3);
  sun.target.position.set(0, 0, -10);

  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    const k = bendK(t);
    // plots
    plots.visible = t < T0(3) + 0.3; if (plots.visible) layoutPlots(t);
    // naive houses rise one by one, sink at S3
    naive.forEach((g, j) => {
      const a = T0(1) + 0.15 + j * 0.5, sink = prog(t, T0(3) + 0.1, 0.8, ease.in);
      const r = prog(t, a, 0.6, ease.out) * (1 - sink);
      g.visible = t >= a && r > 0.01; placeObj(g, naiveS(j), 0, 0, 0, 0); g.scale.set(1, Math.max(0.01, r), 1);
    });
    // coins drain, buyers ask (S2)
    const cOn = t >= T0(2) - 0.05 && t < T0(3);
    coins.forEach((c, n) => {
      const leave = T0(2) + 0.4 + (21 - n) * 0.13, u = clamp((t - leave) / 0.7);
      c.visible = cOn && u < 1;
      c.position.set(CX + u * 9 * Math.cos(n), 0.11 + n * 0.23 + u * 7 - u * u * 4, CZ + u * 6 * Math.sin(n * 2.1)); c.rotation.set(u * 6, 0, u * 4);
    });
    buyers.forEach((b, n) => { b.visible = cOn; b.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.25; });
    bubSay.position.set(CX - 3.4, 2.4, CZ + 3); showAt(bubSay, t, T0(2) + 1.6, T0(3));

    // facade: rises at S3, bends at S7, honey at S11
    fac.visible = t >= T0(3);
    fac.scale.y = Math.max(0.001, prog(t, T0(3) + 0.35, 1.3, ease.out));
    layoutFacade(k);
    const hk = prog(t, T0(11) + 0.4, 2.2);
    wallM.color.lerpColors(PALE, HONEY, hk); trimM.color.lerpColors(PALE, HONEY, hk); colM.color.lerpColors(PALE, HONEY, hk); gndM.color.lerpColors(PALE_D, HONEY_D, hk);
    cols.visible = t >= T0(8);
    if (cols.visible) layoutColumns(k, t, t < T1(8) + 1 ? T0(8) + 0.4 : null);
    // slices + buyers (S4)
    slices.forEach((m, i) => { const a = T0(4) + 0.3 + i * 0.07; showAt(m, t, a, T0(5) + 0.2); });
    sliceBuyers.forEach((p, i) => { p.visible = t >= T0(4) && t < T0(5) + 0.2; if (p.visible) { const u = prog(t, T0(4) + i * 0.04, 2.4, ease.out); placeObj(p, (i + 0.5) * HW + (i % 2 ? 0.8 : -0.8), 0, 0, lerp(16, 2.4, u), 0); p.position.y = Math.abs(Math.sin(t * 8 + i)) * 0.12; } });
    // houses behind: grow at S5, chaos at S13
    houses.forEach((H, i) => {
      H.g.visible = t >= T0(5);
      placeObj(H.g, H.s, 0, 0, 0, k);
      const grow = prog(t, T0(5) + 0.2 + (i % 10) * 0.12 + Math.floor(i / 10) * 0.05, 0.8, ease.back);
      const jump = t >= T0(13) && t < T0(14) ? Math.sin(clamp((t - T0(13) - 0.3 - H.ph * 0.15) / 0.5) * Math.PI) * 0.18 : 0;
      H.g.scale.set(1, Math.max(0.01, grow) , 1); H.blk.scale.y = 1 + jump;
      const sh = t >= T0(13) ? (1 - prog(t, T0(13) + 0.4, 2.6)) : 0;
      H.wins.forEach((m, n) => { m.position.y = m.userData.y0 + Math.sin(t * 9 + n * 2 + i) * 1.6 * sh; m.position.x = m.userData.a0 + Math.cos(t * 7 + n) * 0.8 * sh; });
      H.exts.forEach((m, n) => { const a = T0(13) + 0.2 + ((i * 7 + n * 3) % 20) * 0.1; showAt(m, t, a, 1e9); });
    });
    // scanner (S6)
    scan.visible = t >= T0(6) + 0.3 && t < T0(7);
    if (scan.visible) placeObj(scan, clamp((t - T0(6) - 0.3) / (D(6) - 0.5)) * LEN, 0, 8.5, 1.6, 0);
    // road, traffic, people (after the bend)
    const after = t >= T0(8);
    [road, pave, kerb].forEach(m => (m.visible = after));
    cars.forEach(c => { c.c.visible = after; if (after) { const s = ((c.s0 + c.dirn * c.v * t) % LEN + LEN) % LEN; placeObj(c.c, s, 0, 0, c.off, 1); c.c.rotation.y += c.dirn > 0 ? 0 : Math.PI; } });
    tourists.forEach(p => { p.p.visible = after; if (after) { const s = ((p.s0 + p.v * t) % LEN + LEN) % LEN; placeObj(p.p, s, 0, Math.abs(Math.sin(t * 7 + p.s0)) * 0.1, p.off, 1); } });
    lawnPeople.forEach(p => { p.p.visible = after && t < T0(15); p.p.position.set(-40 + (((p.x0 + 40) + p.v * t) % 80 + 80) % 80, Math.abs(Math.sin(t * 7 + p.z)) * 0.1, p.z); });
    walkers.forEach(w => { w.p.position.set(-60 + (((w.x0 + 60) + w.v * t) % 120 + 120) % 120, Math.abs(Math.sin(t * 7 + w.z)) * 0.1, w.z); });
    hookCrowd.forEach((c, n) => { c.p.visible = t < T0(2); c.p.position.set(c.x, Math.abs(Math.sin(t * 7 + n)) * 0.12, c.z - c.v * t); });
    // fence (S9) and the ha-ha (S10)
    const fUp = prog(t, T0(9) + 1.6, 0.6, ease.back) * (1 - prog(t, T0(10) + 0.2, 0.6, ease.in));
    fence.visible = fUp > 0.01; fence.position.y = -2.3 * (1 - fUp);
    const open = prog(t, T0(10) + 0.6, 1.0, ease.inOut);
    cover.visible = open < 0.999; cover.position.y = -2.3 - 2.4 * open;
    animals.forEach((a, n) => {
      a.g.visible = t >= T0(9) - 0.1 && t < T0(12);
      const z = Math.max(a.stop, a.z0 - a.v * Math.max(0, t - T0(9)));
      const walking = z > a.stop + 0.01;
      a.g.position.set(a.x, walking ? Math.abs(Math.sin(t * 8 + a.ph)) * 0.08 : 0, z);
      a.g.rotation.y = Math.PI / 2 + (walking ? Math.sin(t * 3 + a.ph) * 0.1 : Math.sin(t * 1.5 + a.ph) * 0.35);   // facing north (-z)
    });
    // stone blocks (S11)
    blocks.forEach((b, n) => {
      const a = T0(11) + 0.3 + n * 0.32, u = clamp((t - a) / 0.9); b.visible = t >= a && u < 1 && t < T0(12);
      if (b.visible) { const s = 70 + (n - 7) * 3.2, f0 = frame(s, 1), c = Math.cos(f0.ang), sn = Math.sin(f0.ang); const off = lerp(30, 1.2, ease.out(u)), y = lerp(0.5, 5 + (n % 5) * 2, u) + Math.sin(u * Math.PI) * 6;
        b.position.set(f0.x + off * sn, y, f0.z + off * c); b.rotation.set(u * 5, f0.ang + u * 3, 0); }
    });

    // Gus: gag (S15), finale (S18)
    let gOn = false; mess.visible = false; sparkles.forEach(s => (s.visible = false));
    if (t >= T0(15) - 0.05 && t < T0(16)) {
      gOn = true; mess.visible = t > T0(15) + D(15) * 0.42; if (mess.visible) kit.popScale(mess, prog(t, T0(15) + D(15) * 0.42, 0.35, ease.back));
      const land = prog(t, T0(15), 0.5, ease.out);
      gus.position.set(G.x, 1.2 + (1 - land) * 3, G.z + (1 - land) * 2);
      const preen = t < T0(15) + D(15) * 0.55 ? Math.max(0, Math.sin((t - T0(15)) * 9)) : 0;
      gus.rotation.set(0, -Math.PI / 2, -0.45 * preen); gus.userData.flap(t, land < 0.98);
      sparkles.forEach((s, n) => { s.visible = t > T0(15) + 0.6; const k2 = 0.5 + 0.5 * Math.sin(t * 10 + n * 1.7); s.scale.setScalar(0.4 + k2); s.rotation.y = t * 4 + n; });
    } else if (t >= T0(18) - 0.1) {
      gOn = true; mess.visible = true;
      const land = prog(t, T0(18) - 0.1, 0.6, ease.out);
      gus.scale.setScalar(1.5);
      gus.position.set(G.x - (1 - land) * 4, 1.2 + (1 - land) * 3, G.z);
      gus.rotation.set(0, -0.55 + Math.sin(t * 2.2) * 0.12 * (land > 0.98), 0); gus.userData.flap(t, land < 0.98);
    }
    if (t < T0(18) - 0.1) gus.scale.setScalar(1.4);
    gus.visible = gOn;
    bubFront.position.set(G.x - 0.9, 3.4, G.z - 0.4); showAt(bubFront, t, T0(15) + D(15) * 0.6, T0(16));
    bubNext.position.set(G.x + 2.0, 3.3, G.z + 0.4); showAt(bubNext, t, T0(18) + 0.6, 1e9);

    // HUD labels
    hudShow(lab.l30, t, tThirty, tMoney); hudShow(lab.noMoney, t, tMoney, T0(1));
    hudShow(lab.years, t, T0(2) + 0.3, T0(2) + 1.5);
    hudShow(lab.front, t, T0(3) + 1.2, T0(4)); hudShow(lab.slice, t, T0(4) + 0.2, T0(5)); hudShow(lab.behind, t, T0(5) + 1.0, T0(6));
    hudShow(lab.rule, t, T0(6) + 0.3, T0(7)); hudShow(lab.len, t, t150, T0(8));
    counts.forEach((c, n) => { const a = t114 + n * 0.3; hudShow(c, t, a, n < counts.length - 1 ? a + 0.3 : T0(9)); if (c.visible && n < counts.length - 1) c.userData.hud.k = 1; });
    hudShow(lab.fence, t, T0(9) + 2.0, T0(10)); hudShow(lab.haha, t, T0(10) + 1.0, T0(11));
    hudShow(lab.stone, t, T0(11) + 0.5, t1767 - 0.05); hudShow(lab.years2, t, t1767, T0(12));
    hudShow(lab.back, t, T0(12) + 0.4, T0(13)); hudShow(lab.norules, t, T0(13) + 1.2, T0(14));
    hudShow(lab.qa, t, T0(14) + 0.2, tMary - 0.05); hudShow(lab.ma, t, tMary, T0(15));
    hudShow(lab.y250, t, t250, T0(17));
    hudShow(lab.title, t, T0(17) + 0.4, T0(18)); hudShow(lab.sub, t, T0(17) + 0.9, T0(18));
    dir.apply(t); placeHud(t);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const fp = (s, off, y, k = 0) => { const f = frame(s, k), c = Math.cos(f.ang), sn = Math.sin(f.ang); return [f.x + off * sn, y, f.z + off * c]; };
  const N0 = frame(naiveS(0), 0), N5 = frame(naiveS(5), 0);
  dir.add({ t0: 0, from: { pos: [P0.x - 1, 1.5, P0.z + 6], look: [P0.x + 22, 2.2, P0.z - 34] }, to: { pos: [-16, 4.5, -20], look: [-2, 4, -48] }, ease: ease.linear, push: 0, drift: 0.12 })
    .add({ t0: T0(1), from: { pos: [N5.x + 10, 5, -17], look: [N5.x - 6, 6, -40] }, to: { pos: [N0.x + 8, 3.5, -22], look: [N0.x - 6, 6, -40] }, push: 0.05 })
    .add({ t0: T0(2), from: { pos: [CX + 9, 3.5, CZ + 10], look: [CX - 2, 2.5, CZ] }, to: { pos: [CX + 3, 2.6, CZ + 6], look: [CX - 3, 2.4, CZ] }, push: 0, drift: 0.3 })
    .add({ t0: T0(3), from: { pos: [48, 5, 12], look: [10, 7, -37] }, to: { pos: [26, 12, -6], look: [-6, 8, -37] } })
    .add({ t0: T0(4), from: { pos: [-62, 6, -12], look: [-50, 7, -37] }, to: { pos: [-20, 7, -12], look: [-8, 7, -37] }, push: 0, drift: 0.05 })
    .add({ t0: T0(5), from: { pos: [36, 22, -100], look: [10, 8, -45] }, to: { pos: [-8, 15, -82], look: [-20, 7, -45] } })
    .add({ t0: T0(6), from: { pos: [-60, 4, -24], look: [-45, 8, -37] }, to: { pos: [42, 4, -24], look: [57, 8, -37] }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(7), from: { pos: [10, 120, 95], look: [0, 0, -18] }, to: { pos: [-6, 95, 62], look: [0, 0, -20] }, drift: 0.25 })
    .add({ t0: T0(8), from: { pos: fp(18, 13, 4, 1), look: fp(28, 0, 9, 1) }, to: { pos: fp(52, 12, 6, 1), look: fp(66, 0, 10, 1) }, push: 0, drift: 0.05 })
    .add({ t0: T0(9), from: { pos: [28, 2.6, 78], look: [-2, 3, 32] }, to: { pos: [9, 7.5, 63], look: [0, -1.6, 45.5] }, ease: ease.inOut, push: 0, drift: 0.1 })
    .add({ t0: T0(11), from: { pos: fp(60, 22, 3, 1), look: fp(70, 0, 8, 1) }, to: { pos: fp(76, 14, 11, 1), look: fp(80, 0, 10, 1) } })
    .add({ t0: T0(12), orbit: { center: [0, 0, -30], radius: 82, radius2: 62, height: 30, height2: 18, a0: 2.3, a1: 3.85, lookY: 8 }, push: 0, drift: 0.1 })
    .add({ t0: T0(14), from: { pos: [64, 34, 36], look: [52, 6, -14] }, to: { pos: [70, 26, 18], look: [54, 6, -26] }, drift: 0.2 })
    .add({ t0: T0(15), orbit: { center: [G.x, 0, G.z], radius: 6.2, radius2: 5.4, height: 2.6, height2: 2.9, a0: 0.15, a1: Math.PI - 0.2, lookY: 2.1 }, push: 0, drift: 0 })
    .add({ t0: T0(16), from: { pos: fp(20, 16, 2.5, 1), look: fp(34, 0, 7, 1) }, to: { pos: fp(64, 18, 4, 1), look: fp(80, 0, 8, 1) }, push: 0, drift: 0.05 })
    .add({ t0: T0(17), from: { pos: [-8, 22, 100], look: [0, -2, 10] }, to: { pos: [-2, 12, 46], look: [0, 0, -2] }, ease: ease.inOut, push: 0, drift: 0.15 })
    .add({ t0: T0(18), from: { pos: [G.x - 5.5, 5.3, G.z + 13.5], look: [G.x - 0.6, 5.3, G.z] }, to: { pos: [G.x + 3.5, 5.0, G.z + 12.2], look: [G.x + 1.0, 5.0, G.z] }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([tThirty, T0(2), T0(3), t150, t114 + 2.1, T0(9) + 1.6, T0(10), t1767, T0(12), tMary, t250, T0(17) + 0.4].filter(x => x != null).map(t => ({ t, amount: 5 })));

  // sanity: final camera sees Gus
  { const occ = []; fac.traverse(o => o.isMesh && occ.push(o)); scene.updateMatrixWorld(true);
    if (!kit.isClear(occ, [G.x + 3.5, 5.0, G.z + 12.2], [G.x, 2.1, G.z], 0.5)) console.error('WARN final Gus shot blocked'); }

  // labels draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [tThirty, tMoney, T0(2) + 1.6, T0(3) + 1.2, T0(4) + 0.2, T0(6) + 0.3, t150, t114 + 2.1, T0(10) + 1.0, t1767, tMary, t250, T0(15) + D(15) * 0.6, T0(17) + 0.4, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + 0.4, type: 'thud' }, { t: T0(9) + 1.6, type: 'thud' }, { t: T0(10) + 0.6, type: 'ding' }, { t: T0(13) + 0.3, type: 'thud' });

  if (DEBUG) console.error(`crescent length ${LEN.toFixed(1)} m`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
