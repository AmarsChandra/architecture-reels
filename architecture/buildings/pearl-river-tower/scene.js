// Pearl River Tower (Guangzhou, on the Pearl River): a skyscraper shaped to harvest the wind blowing at it.
// Naive glass box with a roof turbine, wind splashing off a flat face, turning to face the wind, the wing-curved front,
// four openings on two mechanical floors, the funnel speed-up, vertical-axis turbines, cube-law power, wind load relief,
// solar fins, chilled ceilings, Gus's bubble wand in the wind tunnel, the not-quite-zero energy goal, the finished tower.
// One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, lakeTex, concreteTex, uvBox, meshBox, instBoxes, withFollow, placeHud, headPivot, setRod, loftGeo } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const sstep = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

  const SN = { hook: 0, box: 1, splat: 2, turn: 3, wing: 4, holes: 5, funnel: 6, turbine: 7, power: 8, load: 9, solar: 10, office: 11, gag1: 12, gag2: 13, zero: 14, less: 15, finale: 16, reveal: 17, follow: 18 };

  // ---------------- constants ----------------
  const LY = 1.0;                                      // land height above the river
  const W = 56, HD = 15, HT = 310;                     // tower width (x), half depth (z), height
  const YI = [105, 205], HO = 5;                       // mechanical floor (opening) centres, half height
  const OX = [[-21, -7], [7, 21]], OC = [-14, 14];      // opening x ranges and centres
  const RIV0 = -122, RIV1 = -540;                      // river banks (z)
  const occB = [];                                     // camera no-go boxes [x0,y0,z0,x1,y1,z1,tFrom,tTo]
  const wn = {};

  // ---------------- materials ----------------
  const glassTex = canvasTex(128, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#86b2c6'); gr.addColorStop(1, '#7aa6bc');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(210,230,238,0.22)'; g.fillRect(0, 0, w, 16);              // spandrel band (faint)
    g.fillStyle = 'rgba(60,90,105,0.14)'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 2, h);
  });
  const glassMat = new THREE.MeshStandardMaterial({ map: glassTex, roughness: 0.22, metalness: 0.35, flatShading: true });
  const pierTex = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#a9b2b6'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(70,80,86,0.22)'; for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 3); });
  const pierMat = new THREE.MeshStandardMaterial({ map: pierTex, roughness: 0.6, metalness: 0.2, flatShading: true });
  const slabMat = new THREE.MeshStandardMaterial({ map: concreteTex(4, 186), color: 0xc9c6c0, roughness: 0.9 });
  const fillMat = new THREE.MeshStandardMaterial({ map: glassTex, roughness: 0.22, metalness: 0.35, flatShading: true, transparent: true, opacity: 1 });
  const lTex = lakeTex(3); lTex.repeat.set(160, 160);
  const riverMat = new THREE.MeshStandardMaterial({ map: lTex, color: 0x9fb8a8, roughness: 0.4, metalness: 0.1 });
  const paveTex = canvasTex(128, 128, (g, w, h) => { const r = rnd(77); for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { const v = 190 + r() * 25; g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; g.fillRect(x, y, 32, 32); g.fillStyle = 'rgba(90,85,80,0.35)'; g.fillRect(x, y, 32, 2); g.fillRect(x, y, 2, 32); } });

  // ---------------- river, land, far hills ----------------
  const river = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), riverMat); river.rotation.x = -Math.PI / 2; river.receiveShadow = true; scene.add(river);
  const landMat = new THREE.MeshStandardMaterial({ color: 0xcfc8b8, roughness: 1 });
  meshBox(scene, new THREE.BoxGeometry(5000, LY + 3, 2400), landMat, [0, (LY - 3) / 2, RIV0 + 1200], false);
  meshBox(scene, new THREE.BoxGeometry(5000, LY + 3, 2400), landMat, [0, (LY - 3) / 2, RIV1 - 1200], false);
  kit.box(scene, [5000, LY + 3.05, 1.2], 0x8d8a82, [0, -3, RIV0 + 0.4]);
  kit.box(scene, [5000, LY + 3.05, 1.2], 0x8d8a82, [0, -3, RIV1 - 0.4]);
  occB.push([-3000, -50, RIV0, 3000, LY + 0.4, 3000, 0, 1e9], [-3000, -50, -4000, 3000, LY + 0.4, RIV1, 0, 1e9]);
  // promenade + railing, road, plaza
  paveTex.repeat.set(200, 4);
  meshBox(scene, new THREE.BoxGeometry(1600, 0.12, 18), new THREE.MeshStandardMaterial({ map: paveTex, roughness: 0.95 }), [0, LY + 0.06, -112], false);
  const posts = []; for (let x = -800; x < 800; x += 2.5) posts.push({ p: [x, LY + 0.55, RIV0 + 1.0], s: [0.12, 1.1, 0.12] });
  instBoxes(scene, kit.mat(0x5a5e64), posts, false);
  kit.box(scene, [1600, 0.12, 0.18], 0x5a5e64, [0, LY + 1.08, RIV0 + 1.0]);
  kit.box(scene, [3000, 0.06, 14], 0x5a5e64, [0, LY, -94]);
  for (let x = -1500; x < 1500; x += 9) kit.box(scene, [3.5, 0.08, 0.25], 0xf2efe6, [x, LY + 0.02, -94]);
  const plTex = canvasTex(128, 128, (g, w, h) => { const r = rnd(78); for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { const v = 200 + r() * 20; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(x, y, 32, 32); g.fillStyle = 'rgba(90,85,80,0.3)'; g.fillRect(x, y, 32, 2); g.fillRect(x, y, 2, 32); } });
  plTex.repeat.set(30, 24);
  meshBox(scene, new THREE.BoxGeometry(140, 0.1, 112), new THREE.MeshStandardMaterial({ map: plTex, roughness: 0.95 }), [0, LY + 0.05, -30], false);
  // far hills to the north
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x6f8c72, roughness: 1, flatShading: true });
  const rH = rng(91);
  for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), hillMat); m.scale.set(300 + rH() * 300, 90 + rH() * 90, 200 + rH() * 120); m.position.set(-2400 + n * 360 + rH() * 100, -10, 1500 + rH() * 300); scene.add(m); }

  // ---------------- city (instanced, low contrast) ----------------
  const blocks = [];
  const rC = rng(23);
  const clear = (x, z) => (Math.abs(x) < 95 && z > -100 && z < 95);
  for (let x = -1100; x < 1100; x += 34) for (let z = -76; z < 1100; z += 34) {
    if (rC() > 0.78) continue;
    const cx = x + rC() * 8, cz = z + rC() * 8;
    if (clear(cx, cz)) continue;
    const near = Math.hypot(cx, cz) < 450;
    const h = 15 + Math.pow(rC(), 2.4) * (near ? 95 : 165) + (!near && rC() < 0.05 ? 70 : 0);
    const w = 16 + rC() * 12, d = 16 + rC() * 12;
    blocks.push({ x: cx, z: cz, w, d, h });
  }
  for (let x = -1300; x < 1300; x += 38) for (let z = RIV1 - 30; z > -1200; z -= 38) {
    if (rC() > 0.75) continue;
    const h = 15 + Math.pow(rC(), 2.2) * 120;
    blocks.push({ x: x + rC() * 8, z: z - rC() * 8, w: 16 + rC() * 12, d: 16 + rC() * 12, h });
  }
  const cityCols = [0xc9cdd1, 0xbfc6cc, 0xd6d0c4, 0xb8c2c8, 0xcfd4d6, 0xc4beb2];
  const cityTex = canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let y = 4; y < h; y += 10) for (let x = 3; x < w; x += 16) { g.fillStyle = 'rgba(40,60,80,0.2)'; g.fillRect(x, y, 11, 6); } });
  instBoxes(scene, new THREE.MeshStandardMaterial({ map: cityTex, roughness: 0.85 }), blocks.map((o, i) => ({ p: [o.x, LY + o.h / 2, o.z], s: [o.w, o.h, o.d], c: cityCols[i % 6] })));
  // roof caps (slightly darker) for a little detail
  instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 0.9 }), blocks.filter((o, i) => i % 2 === 0).map((o, i) => ({ p: [o.x, LY + o.h + 1.2, o.z], s: [o.w * 0.5, 2.4, o.d * 0.5], c: 0x9aa2a8 })), false);
  blocks.forEach(o => occB.push([o.x - o.w / 2 - 1.5, -10, o.z - o.d / 2 - 1.5, o.x + o.w / 2 + 1.5, LY + o.h + 4, o.z + o.d / 2 + 1.5, 0, 1e9]));

  // ---------------- trees along the promenade and plaza ----------------
  const treeList = [];
  const rT = rng(17);
  for (let x = -790; x < 790; x += 11) treeList.push({ x: x + rT() * 3, z: -105 + rT() * 1.5, h: 7 + rT() * 3 });
  for (let x = -60; x <= 60; x += 15) for (const z of [-75, 25]) if (Math.abs(x) > 34 || z === -75) treeList.push({ x, z, h: 6 + rT() * 2 });
  {
    const trM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.3, 1, 5).translate(0, 0.5, 0), kit.mat(0x6b4f36), treeList.length);
    const crM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), treeList.length);
    const d = new THREE.Object3D(), c = new THREE.Color();
    treeList.forEach((o, i) => {
      d.position.set(o.x, LY, o.z); d.rotation.set(0, 0, 0); d.scale.set(1, o.h * 0.45, 1); d.updateMatrix(); trM.setMatrixAt(i, d.matrix);
      d.position.set(o.x, LY + o.h * 0.62, o.z); d.rotation.set(0, i, 0); d.scale.set(o.h * 0.36, o.h * 0.34, o.h * 0.36); d.updateMatrix(); crM.setMatrixAt(i, d.matrix);
      crM.setColorAt(i, c.set([0x5f9a4a, 0x6faa55, 0x528c42][i % 3]));
    });
    [trM, crM].forEach(m => { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; if (m.instanceColor) m.instanceColor.needsUpdate = true; scene.add(m); });
  }

  // cars, walkers, river boats
  const cars = [];
  for (let n = 0; n < 18; n++) { const w = n % 2 === 0; const c = kit.car(scene, [0, LY, w ? -91 : -97], style.PALETTE.cars[n % 7], w ? Math.PI : 0); cars.push({ c, w, x0: n * 83, v: 14 + (n % 3) * 2 }); }
  const walkers = [];
  const rW = rng(44);
  for (let n = 0; n < 40; n++) { const p = kit.person(scene, [0, LY + 0.1, 0]); p.children[0].material = kit.mat([0x6f8fb0, 0xd9a05a, 0x9a6fb0, 0x5f9a74, 0xc96a5a, 0x2f4f7f][n % 6]); walkers.push({ p, d: n % 2 ? 1 : -1, z: -118 + rW() * 9, x0: rW() * 500, v: 1.1 + rW() * 0.5, ph: rW() * 6 }); }
  const boats = [];
  for (let n = 0; n < 9; n++) {
    const b = new THREE.Group(); scene.add(b);
    const L = n % 3 === 0 ? 34 : 20;
    kit.box(b, [L, 2.2, 7], [0x3a4a5a, 0x6a5a48, 0xe8e2d6][n % 3], [0, -0.6, 0]);
    kit.box(b, [L * 0.3, 3, 5.4], 0xf2efe6, [-L * 0.3, 1.6, 0]);
    kit.box(b, [L * 0.3, 0.3, 5.6], 0x2f6f8f, [-L * 0.3, 4.6, 0]);
    if (n % 3 !== 0) for (let k = 0; k < 3; k++) kit.box(b, [3.4, 1.6, 4.8], [0xd96a4a, 0x4f8fd6, 0xf2c14e][(n + k) % 3], [L * 0.05 + k * 3.6, 1.6, 0]);
    boats.push({ b, L, x0: -700 + n * 170, z: -170 - (n % 4) * 85, v: (n % 2 ? 1 : -1) * (5 + n * 0.5) });
  }
  const boatX = (o, t) => -900 + ((((o.x0 + o.v * t) + 900) % 1800) + 1800) % 1800;

  // ---------------- the tower ----------------
  const tower = new THREE.Group(); scene.add(tower); tower.matrixAutoUpdate = false;
  const gsum = y => YI.reduce((s, yi) => s + Math.exp(-Math.pow((y - yi) / 20, 2)), 0);
  let KC = 0;                                          // 0 = plain box, 1 = sculpted wing front
  const bulgeF = (y, k) => k * (6 - 10 * gsum(y) - (y > 282 ? 15 * Math.pow((y - 282) / 28, 2) : 0));
  const bulgeB = (y, k) => k * (2 - 4.5 * gsum(y) - (y > 290 ? 6 * Math.pow((y - 290) / 20, 2) : 0));
  const planK = (x, k) => 1 - k * 0.2 * Math.pow(2 * x / W, 2);
  const zf = (x, y, k = KC) => -(HD + bulgeF(y, k)) * planK(x, k);
  const zb = (x, y, k = KC) => (HD + bulgeB(y, k)) * planK(x, k);
  // pieces: [xa, xb, y0, y1, ny, nx, material, kind]
  const pieces = [
    [-W / 2, W / 2, 0, YI[0] - HO, 21, 14, glassMat, 'seg'],
    [-W / 2, W / 2, YI[0] + HO, YI[1] - HO, 18, 14, glassMat, 'seg'],
    [-W / 2, W / 2, YI[1] + HO, HT, 20, 14, glassMat, 'seg'],
  ];
  for (const yi of YI) {
    pieces.push([-W / 2, OX[0][0], yi - HO, yi + HO, 2, 2, pierMat, 'pier'], [OX[0][1], OX[1][0], yi - HO, yi + HO, 2, 3, pierMat, 'pier'], [OX[1][1], W / 2, yi - HO, yi + HO, 2, 2, pierMat, 'pier']);
    for (const ox of OX) pieces.push([ox[0], ox[1], yi - HO, yi + HO, 2, 3, fillMat, 'fill']);
  }
  const pieceMeshes = pieces.map(p => { const m = new THREE.Mesh(new THREE.BufferGeometry(), [p[6], slabMat]); m.castShadow = true; m.receiveShadow = true; m.userData.kind = p[7]; tower.add(m); return m; });
  let lastKC = -1;
  function rebuild(k) {
    if (Math.abs(k - lastKC) < 1e-4) return; lastKC = k; KC = k;
    pieces.forEach((p, i) => { pieceMeshes[i].geometry.dispose(); pieceMeshes[i].geometry = loftGeo(p[0], p[1], p[2], p[3], p[4], p[5], (x, y) => zf(x, y, k), (x, y) => zb(x, y, k), p[7] === 'pier' ? 4 : 8, 4.2); });
  }
  rebuild(0);
  const fillers = pieceMeshes.filter(m => m.userData.kind === 'fill');
  // the naive rooftop turbine
  const roofT = new THREE.Group(); roofT.position.set(0, HT, 0); tower.add(roofT);
  kit.box(roofT, [0.8, 14, 0.8], 0xe8eaec, [0, 0, 0]);
  kit.box(roofT, [1.6, 1.6, 3.2], 0xe8eaec, [0, 14, 0.4]);
  const roofRotor = new THREE.Group(); roofRotor.position.set(0, 14.8, -1.4); roofT.add(roofRotor);
  for (let b = 0; b < 3; b++) { const piv = new THREE.Group(); piv.rotation.z = b * 2 * Math.PI / 3; roofRotor.add(piv); kit.box(piv, [0.7, 8, 0.25], 0xf4f4f2, [0, 0, 0]); }
  roofT.rotation.y = -Math.PI / 2;
  // vertical-axis turbines in the four openings
  const turbines = [];
  const bladeMat = kit.mat(0xf2f4f5, { roughness: 0.4, metalness: 0.3 });
  for (const yi of YI) for (const xc of OC) {
    const g = new THREE.Group(); g.position.set(xc, yi - HO, 0); tower.add(g);
    kit.box(g, [0.6, 10, 0.6], 0x8e959c, [0, 0, 0], { metalness: 0.5 });
    const rot = new THREE.Group(); g.add(rot);
    for (let b = 0; b < 3; b++) {
      const a = b * 2 * Math.PI / 3, piv = new THREE.Group(); piv.rotation.y = a; rot.add(piv);
      const bl = kit.box(piv, [1.7, 7.4, 0.3], null, [3.0, 1.3, 0], { material: bladeMat }); bl.rotation.y = 0.35;
      kit.box(piv, [3.0, 0.25, 0.25], 0x8e959c, [1.5, 1.5, 0]); kit.box(piv, [3.0, 0.25, 0.25], 0x8e959c, [1.5, 8.3, 0]);
    }
    g.visible = false; turbines.push({ g, rot, xc, yi });
  }
  // solar fins on the front (built once for the curved shape)
  const finRows = [];
  for (let y = 12; y < 284; y += 10.5) if (Math.min(...YI.map(yi => Math.abs(y - yi))) > 11) finRows.push(y);
  const finList = [];
  finRows.forEach((y, r) => { for (let s = 0; s < 7; s++) { const xa = -W / 2 + 0.6 + s * (W - 1.2) / 7, xb = xa + (W - 1.2) / 7; finList.push({ r, y, xa, xb }); } });
  const finMat = new THREE.MeshStandardMaterial({ color: 0x243a66, roughness: 0.25, metalness: 0.5, emissive: 0x2a5aa8, emissiveIntensity: 0 });
  const finIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), finMat, finList.length); finIM.castShadow = true; finIM.frustumCulled = false; tower.add(finIM);
  const _o = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  function setFins(t) {
    finList.forEach((f, i) => {
      const k = t < T0(SN.solar) ? 0 : prog(t, T0(SN.solar) + 0.15 + f.r * 0.07, 0.45, ease.back);
      if (k < 0.002) { finIM.setMatrixAt(i, ZERO); return; }
      const A = V3(f.xa, f.y, zf(f.xa, f.y, 1)), B = V3(f.xb, f.y, zf(f.xb, f.y, 1)), M = A.clone().add(B).multiplyScalar(0.5);
      const ry = -Math.atan2(B.z - A.z, B.x - A.x), out = 1.0 * k;
      _o.position.set(M.x + Math.sin(ry) * 0, M.y, M.z - out); _o.rotation.set(-0.35, ry, 0); _o.scale.set(A.distanceTo(B) * 0.98, 0.25, 1.9 * Math.max(k, 0.05)); _o.updateMatrix(); finIM.setMatrixAt(i, _o.matrix);
    });
    finIM.instanceMatrix.needsUpdate = true;
  }
  setFins(0); let lastFinKey = 'none';

  // ---------------- wind streaks ----------------
  const streakMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, fog: false });
  const streakGeo = new THREE.BoxGeometry(0.9, 0.9, 18);
  const streaks = [];
  const rS = rng(66);
  for (let n = 0; n < 120; n++) {
    const m = new THREE.Mesh(streakGeo, streakMat); m.visible = false; scene.add(m);
    const j = n % 4;
    streaks.push({ m, ph: rS(), r1: rS(), r2: rS(), r3: rS(), tgt: n % 10 < 7 ? j : -1 });
  }
  const zLin = (p, z0, z1) => lerp(z0, z1, p);
  const zFun = p => p < 0.62 ? lerp(-170, -14, p / 0.62) : p < 0.6756 ? lerp(-14, 14, (p - 0.62) / 0.0556) : lerp(14, 100, (p - 0.6756) / 0.3244);
  // streak position at travel parameter p for a mode
  function streakPos(o, p, mode) {
    if (mode === 'hook') {
      const x0 = -330 + o.r1 * 330, y0 = 2 + o.r2 * 40, z = zLin(p, -230, 40);
      const hw = HD + 7, b = sstep(-80, -32, z) * (1 - sstep(30, 80, z));
      const x = Math.abs(x0) < hw ? x0 + Math.sign(x0 || 1) * (hw - Math.abs(x0)) * b : x0;
      return V3(x, LY + y0, z);
    }
    if (mode === 'splat') {                       // tower turned side-on: narrow flat face at z = -W/2
      const x0 = -40 + o.r1 * 80, y0 = 20 + o.r2 * 280, zl = zLin(p, -200, 40), face = -W / 2 - 2;
      if (Math.abs(x0) > HD + 4) return V3(x0, y0, zl);
      const ex = Math.max(0, zl - face);
      return V3(x0 + Math.sign(x0 || 1) * ex * 1.1, y0 + (o.r3 - 0.5) * ex * 0.7, Math.min(zl, face) - ex * 0.25);
    }
    if (mode === 'around') {
      const x0 = -70 + o.r1 * 140, y0 = 15 + o.r2 * 285, z = zLin(p, -200, 120);
      const hw = W / 2 + 6, b = sstep(-75, -24, z) * (1 - sstep(24, 75, z));
      const x = Math.abs(x0) < hw ? x0 + Math.sign(x0 || 1) * (hw - Math.abs(x0)) * b : x0;
      return V3(x, y0, z);
    }
    // funnel: 70% of streaks squeeze into the four openings, the rest slide round the sides
    if (o.tgt < 0) return streakPos(o, p, 'around');
    const xc = OC[o.tgt % 2], yc = YI[o.tgt >> 1], x0 = xc + (o.r1 - 0.5) * 50, y0 = yc + (o.r2 - 0.5) * 40, z = zFun(p);
    const c = sstep(-95, -15, z), e = sstep(16, 90, z);
    const x = lerp(x0, xc + (x0 - xc) * 0.12, c) + (x0 - xc) * 0.5 * e, y = lerp(y0, yc + (y0 - yc) * 0.1, c) + (y0 - yc) * 0.4 * e;
    return V3(x, y, z);
  }
  const streakMode = t => {
    if (t < T0(SN.box)) return 'hook';
    if (t < T0(SN.splat)) return null;
    if (t < T0(SN.turn)) return 'splat';
    if (t < T0(SN.wing)) return null;
    if (t < T0(SN.holes)) return 'around';
    if (t < T0(SN.funnel)) return null;
    if (t < T0(SN.load)) return 'funnel';
    if (t < T0(SN.load) + D(SN.load) * 0.45) return null;
    if (t < T0(SN.solar)) return 'funnel';
    if (t >= T0(SN.gag1) && t < T0(SN.zero)) return 'funnel';
    return null;
  };

  // ---------------- wind-load arrows (S9) ----------------
  const arrowMat = kit.mat(0x58c8ff, { emissive: 0x104870 });
  const arrows = [];
  for (let n = 0; n < 5; n++) {
    const a = new THREE.Group(); scene.add(a); a.visible = false;
    const head = new THREE.Mesh(new THREE.ConeGeometry(7, 14, 12), arrowMat); head.rotation.x = Math.PI / 2; head.position.z = 7; a.add(head);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 26, 10), arrowMat); shaft.rotation.x = Math.PI / 2; shaft.position.z = -13; a.add(shaft);
    arrows.push(a);
  }

  // ---------------- power bars inside the opening (S8) ----------------
  const barGrp = new THREE.Group(); tower.add(barGrp); barGrp.visible = false;
  const windBar = kit.box(barGrp, [1.2, 1, 1.2], 0x58c8ff, [0, 0, 0], { emissive: 0x104870 });
  const powBar = kit.box(barGrp, [1.2, 1, 1.2], 0xffd34a, [0, 0, 1.8], { emissive: 0x806010 });
  kit.box(barGrp, [1.8, 0.2, 4.0], 0x3a3f47, [0, 0, 0.9]);
  barGrp.position.set(19.0, YI[0] - HO, -1.5);
  const baseUp = m => { m.geometry = m.geometry.clone().translate(0, 0.5, 0); m.position.y = 0; };
  baseUp(windBar); baseUp(powBar);

  // ---------------- office with chilled ceilings (S11) ----------------
  const OY = 150, office = new THREE.Group(); scene.add(office); office.visible = false;
  const offFloor = new THREE.MeshStandardMaterial({ map: concreteTex(9, 214), color: 0xd8d4cc, roughness: 0.9 });
  meshBox(office, new THREE.BoxGeometry(46, 0.4, 26), offFloor, [0, OY - 0.2, 0], false);
  meshBox(office, new THREE.BoxGeometry(46, 0.4, 26), kit.mat(0xf2f1ee), [0, OY + 4.4, 0], false);
  kit.box(office, [46, 4.2, 0.4], 0xe6e2da, [0, OY, 13]);                 // back wall
  kit.box(office, [0.4, 4.2, 26], 0xe6e2da, [-23, OY, 0]); kit.box(office, [0.4, 4.2, 26], 0xe6e2da, [23, OY, 0]);
  for (const x of [-6, 6]) kit.box(office, [3.2, 3.0, 0.1], 0x9aa3a8, [x, OY, 12.75], { metalness: 0.5 });
  const winGlass = new THREE.Mesh(new THREE.BoxGeometry(46, 4.2, 0.1), new THREE.MeshStandardMaterial({ color: 0xbfe0ee, transparent: true, opacity: 0.18, roughness: 0.05 }));
  winGlass.position.set(0, OY + 2.1, -13); office.add(winGlass);
  for (let x = -22.5; x <= 22.6; x += 3) kit.box(office, [0.16, 4.2, 0.2], 0x3a3f47, [x, OY, -13]);
  kit.box(office, [46, 0.5, 0.25], 0x3a3f47, [0, OY, -13]);
  const pipes = [];
  for (let z = -11.5; z <= 11.6; z += 1.15) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 44, 6), new THREE.MeshStandardMaterial({ color: 0x4a9ad8, emissive: 0x2a8ae8, emissiveIntensity: 0.2, roughness: 0.4 }));
    m.rotation.z = Math.PI / 2; m.position.set(0, OY + 4.05, z); office.add(m); pipes.push({ m, z });
  }
  for (let x = -21; x <= 21; x += 6) kit.box(office, [0.25, 0.25, 24], 0xc8ccd0, [x, OY + 3.95, 0]);
  const deskMat = kit.mat(0xd9c3a0), screenMat = kit.mat(0x2d3a46, { emissive: 0x1a3048 });
  const workers = [];
  for (let z = -8; z <= 9; z += 5.5) for (let x = -18; x <= 18; x += 4.5) {
    kit.box(office, [2.2, 0.08, 1.0], null, [x, OY + 0.74, z], { material: deskMat });
    for (const dx of [-1, 1]) kit.box(office, [0.08, 0.74, 0.9], null, [x + dx, OY, z], { material: deskMat });
    kit.box(office, [0.9, 0.55, 0.06], null, [x, OY + 0.82, z + 0.3], { material: screenMat });
    if ((x * 7 + z * 3) % 3 !== 0) { const p = kit.person(office, [x, OY, z + 0.95], 0.95); p.children[0].material = kit.mat([0x6f8fb0, 0xd9a05a, 0x9a6fb0, 0x5f9a74, 0xc96a5a][workers.length % 5]); workers.push(p); }
  }
  for (const [x, z] of [[-21.5, -11], [21.5, -11], [-21.5, 11]]) { kit.box(office, [0.8, 0.8, 0.8], 0xb86a4a, [x, OY, z]); const pl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 0), kit.mat(0x4f8a3e)); pl.position.set(x, OY + 1.5, z); office.add(pl); }
  // cool "air" flakes drifting down from the ceiling
  const flakeIM = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.85 }), 260);
  flakeIM.frustumCulled = false; office.add(flakeIM);
  const rFl = rng(55), flakes = []; for (let n = 0; n < 260; n++) flakes.push({ x: -21 + rFl() * 42, z: -11 + rFl() * 22, ph: rFl(), v: 0.5 + rFl() * 0.4 });

  // ---------------- energy gauge + bars on the plaza (S14-S15) ----------------
  const GX = V3(-24, LY, -62);
  const gauge = new THREE.Group(); gauge.position.copy(GX); scene.add(gauge); gauge.visible = false;
  const gTex = canvasTex(512, 280, (g, w, h) => {
    g.fillStyle = '#f6f2e8'; g.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h - 20;
    for (let k = 0; k < 60; k++) {
      const a0 = Math.PI + k / 60 * Math.PI, a1 = Math.PI + (k + 1) / 60 * Math.PI, f = k / 59;
      g.strokeStyle = `rgb(${Math.round(lerp(232, 90, f))},${Math.round(lerp(96, 196, f))},${Math.round(lerp(70, 110, f))})`; g.lineWidth = 46;
      g.beginPath(); g.arc(cx, cy, 200, a0, a1 + 0.01); g.stroke();
    }
    g.fillStyle = '#222'; g.font = '800 40px Poppins'; g.textAlign = 'center';
    g.fillText('100%', 70, h - 30); g.fillText('ZERO', w - 72, h - 30);
  });
  const dial = new THREE.Mesh(new THREE.PlaneGeometry(22, 12), new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.8 }));
  dial.position.set(0, 14 + 5.4, 0); dial.rotation.y = Math.PI; gauge.add(dial);
  { const back = kit.box(gauge, [22.6, 12.6, 0.6], 0x3a3f47, [0, 13.1, 0.4]); back.castShadow = true; }
  kit.box(gauge, [1.2, 13.2, 1.2], 0x3a3f47, [0, 0, 0.6]);
  const needle = new THREE.Group(); needle.position.set(0, 14 + 0.4, -0.2); gauge.add(needle);
  kit.box(needle, [0.5, 8.4, 0.25], 0x222222, [0, 0, 0]); { const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.4, 16), kit.mat(0x222222)); hub.rotation.x = Math.PI / 2; needle.add(hub); }
  occB.push([GX.x - 12, -5, GX.z - 2, GX.x + 12, LY + 26, GX.z + 2, T0(SN.zero) - 0.01, T0(SN.finale)]);
  const ebars = new THREE.Group(); scene.add(ebars); ebars.visible = false;
  const typBar = kit.box(ebars, [7, 1, 7], 0xa8acb0, [0, 0, 0]); const ourBar = kit.box(ebars, [7, 1, 7], 0x6cc38a, [11, 0, 0], { emissive: 0x1a4028 });
  baseUp(typBar); baseUp(ourBar);
  ebars.position.set(8, LY, -66);
  occB.push([3, -5, -71, 24, LY + 40, -61, T0(SN.zero) - 0.01, T0(SN.finale)]);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  // bubble wand held in the beak
  const wand = new THREE.Group(); head.add(wand); wand.position.set(0.42, 0.12, 0);
  { const st = kit.box(wand, [0.55, 0.04, 0.04], 0xe86a5c, [0.27, 0, 0]); st.rotation.z = 0.5; st.position.set(0.24, 0.12, 0); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 8, 20), kit.mat(0xe86a5c)); ring.rotation.y = Math.PI / 2; ring.position.set(0.52, 0.3, 0); wand.add(ring);
  // final perch: a granite bollard by the river railing
  const GF = V3(110, LY + 1.1, RIV0 + 1.8);
  kit.box(scene, [0.7, 1.1, 0.7], 0x9a9690, [GF.x, LY, GF.z]);
  kit.box(scene, [0.8, 0.08, 0.8], 0x8a8680, [GF.x, LY + 1.08, GF.z]);
  const GFT = V3(GF.x, LY + 1.16, GF.z);
  // gag positions: the lower west opening
  const GO = { x: OC[0] + 5.0, y: YI[0] - HO };

  // bubbles
  const NB = 240;
  const bubMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, roughness: 0.05, metalness: 0.2, emissive: 0x6a7a8a, emissiveIntensity: 0.6, depthWrite: false });
  const bubIM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), bubMat, NB); bubIM.frustumCulled = false; scene.add(bubIM); bubIM.visible = false;
  const rBu = rng(31), bubs = []; for (let n = 0; n < NB; n++) bubs.push({ r1: rBu(), r2: rBu(), r3: rBu(), ph: rBu() * 6, v: 2.2 + rBu() * 2.6 });
  { const c = new THREE.Color(); for (let n = 0; n < NB; n++) bubIM.setColorAt(n, c.set([0xbfefff, 0xffc8ef, 0xfff3b0, 0xc8ffd8, 0xd8c8ff][n % 5])); bubIM.instanceColor.needsUpdate = true; }

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  Object.assign(wn, {
    n71: wAt(/^seventy/i, 0, 1.2), power0: wAt(/^power/i, 0, T1(0) - 0.5),
    box: wAt(/^box/i, 1, T0(1) + 2.0), roof: wAt(/^roof/i, 1, T1(1) - 0.4),
    slams: wAt(/^slam/i, 2, T0(2) + 1.6), spills: wAt(/^spill/i, 2, T1(2) - 1.2),
    turn: wAt(/^turn/i, 3, T0(3) + 1.6), face3: wAt(/^face/i, 3, T1(3) - 1.2),
    curve: wAt(/^curve/i, 4, T0(4) + 0.6), wing: wAt(/^wing/i, 4, T0(4) + 1.4),
    four: wAt(/^four/i, 5, T0(5) + 0.6), two5: wAt(/^two/i, 5, T1(5) - 1.6),
    funnels: wAt(/^funnel/i, 6, T0(6) + 1.0), twice: wAt(/^twice/i, 6, T1(6) - 1.0),
    vertical: wAt(/^vertical/i, 7, T1(7) - 1.0),
    dbl: wAt(/^double/i, 8, T0(8) + 0.4), eight: wAt(/^eight/i, 8, T1(8) - 0.8),
    shoves: wAt(/^shove/i, 9, T0(9) + 1.2), letting: wAt(/^letting/i, 9, T0(9) + 2.6), push: wAt(/^push/i, 9, T1(9) - 0.4),
    solar: wAt(/^solar/i, 10, T1(10) - 0.9), fins: wAt(/^fins/i, 10, T0(10) + 2.4),
    chilled: wAt(/^chill/i, 11, T0(11) + 0.6), blasting: wAt(/^blast/i, 11, T1(11) - 1.0),
    wand: wAt(/^wand/i, 12, T1(12) - 0.4),
    blow: wAt(/^blow/i, 13, T0(13) + 0.8), river: wAt(/^river/i, 13, T0(13) + 2.4), city: wAt(/^city/i, 13, T1(13) - 0.3),
    zero: wAt(/^zero/i, 14, T0(14) + 1.8), quite: wAt(/^quite/i, 14, T1(14) - 0.8),
    n58: wAt(/^fifty/i, 15, T0(15) + 2.2), typical: wAt(/^typical/i, 15, T1(15) - 0.6),
    n310: wAt(/^three/i, 16, T0(16) + 1.0), shaped: wAt(/^shaped/i, 16, T1(16) - 1.0),
  });
  Hh(lbl('71 STOREYS', YEL), Math.max(wn.n71 - 0.1, 2.1), T0(1), 0, YA, 0.12);
  Hh(lbl('WIND → POWER', BLU), wn.power0 - 0.3, T0(1), 0, YB, 0.11);
  Hh(lbl('PLAIN BOX?', WRM), wn.box - 0.2, T0(2), 0, YA, 0.12);
  Hh(lbl('ROOF TURBINE', WRM), wn.roof - 0.3, T0(2), 0, YB, 0.1);
  Hh(lbl('SPLAT!', ORG), wn.slams - 0.05, T0(3), 0, YA, 0.14);
  Hh(lbl('FACE THE WIND', YEL), wn.face3 - 0.2, T0(4), 0, YA, 0.12);
  Hh(lbl('WING SHAPE', YEL), wn.wing - 0.1, T0(5), 0, YA, 0.12);
  Hh(lbl('4 OPENINGS', YEL), wn.four - 0.1, T0(6), 0, YA, 0.12);
  Hh(lbl('ON 2 MECHANICAL FLOORS', WRM), wn.two5 - 0.1, T0(6), 0, YB, 0.09);
  Hh(lbl('FUNNEL', BLU), wn.funnels - 0.1, T0(7), 0, YA, 0.13);
  Hh(lbl('≈ 2× FASTER', YEL), wn.twice - 0.1, T0(7), 0, YB, 0.12);
  Hh(lbl('VERTICAL-AXIS TURBINE', YEL), wn.vertical - 0.4, T0(8), 0, YA, 0.09);
  Hh(lbl('2× WIND SPEED', BLU), wn.dbl - 0.1, T0(9), 0, YA, 0.11);
  Hh(lbl('≈ 8× POWER', YEL), wn.eight - 0.1, T0(9), 0, YB, 0.13);
  Hh(lbl('WIND LOAD', ORG), wn.shoves - 0.15, wn.letting + 0.3, 0, YA, 0.13);
  Hh(lbl('LESS PUSH', GRN), wn.push - 0.4, T0(10), 0, YA, 0.13);
  Hh(lbl('SOLAR FINS', YEL), wn.solar - 0.2, T0(11), 0, YA, 0.12);
  Hh(lbl('CHILLED CEILINGS', BLU), wn.chilled - 0.2, T0(12), 0, YA, 0.11);
  Hh(lbl('NO BLASTING AIR', WRM), wn.blasting - 0.2, T0(12), 0, YB, 0.1);
  Hh(lbl('BUBBLE WAND', WRM), wn.wand - 0.2, T0(13), 0, YA, 0.11);
  Hh(kit.bubble(scene, 'Bubble factory!', [0, 0, 0], 1), wn.river - 0.2, T0(14), -0.2, 0.62, 0.13);
  Hh(lbl('GOAL: ZERO ENERGY', YEL), wn.zero - 0.2, T0(15), 0, YA, 0.1);
  Hh(lbl('NOT QUITE…', ORG), wn.quite - 0.2, T0(15), 0, YB, 0.11);
  Hh(lbl('≈ 58% LESS ENERGY', GRN), wn.n58 - 0.1, T0(16), 0, YA, 0.1);
  Hh(lbl("DESIGNERS' ESTIMATE", WRM), wn.n58 + 0.5, T0(16), 0, YB, 0.09);
  Hh(lbl('≈ 310 M', YEL), wn.n310 - 0.1, T0(17), 0, YA, 0.13);
  Hh(lbl('PEARL RIVER TOWER'), T0(17) + 0.3, END + 1, 0, 1.3, 0.1);
  Hh(lbl('Guangzhou, China', WRM), T0(17) + 0.8, T0(18), 0, 0.84, 0.08);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(18) + 0.6, END + 1, 0.55, -0.42, 0.1);

  // ---------------- timeline ----------------
  const focusSun = (x, y, z) => { sun.target.position.set(x, y, z); sun.position.set(x + 120, y + 200, z + 140); sun.target.updateMatrixWorld(); };
  const towerRotY = t => t < T0(SN.turn) ? Math.PI / 2 : Math.PI / 2 * (1 - prog(t, wn.turn - 0.3, 1.6, ease.inOut));
  const curveK = t => prog(t, wn.curve - 0.2, 2.0, ease.inOut);
  const holeK = t => prog(t, wn.four - 0.2, 1.4, ease.inOut);
  const towerGrow = t => 0.04 + 0.96 * prog(t, 0.05, 2.8, ease.inOut);
  const leanK = t => (t >= T0(SN.load) && t < T0(SN.solar)) ? 0.04 * prog(t, wn.shoves - 0.5, 1.0, ease.inOut) * (1 - prog(t, wn.letting + 0.2, 1.4, ease.inOut)) : 0;
  const _rot = new THREE.Matrix4(), _sh = new THREE.Matrix4(), _sc = new THREE.Matrix4();
  const GG = T0(SN.gag1), G2 = T0(SN.gag2);
  const gusPath = t => {                               // Gus in the opening during the gag (tower local = world, rot 0)
    const k = prog(t, GG + 0.1, D(SN.gag1) - 0.2, ease.inOut);
    return V3(GO.x, GO.y, lerp(zf(GO.x, YI[0] - HO, 1) + 1.2, 1.5, k));
  };
  on(t => {
    const gold = prog(t, T0(SN.reveal) - 0.3, 1.4);
    setGolden(gold);
    scene.fog.near = 500; scene.fog.far = 2600;
    lTex.offset.set(t * 0.01, t * 0.02);
    const offOn = t >= T0(SN.office) && t < GG;
    if (offOn) focusSun(0, OY, 0); else if (t >= T0(SN.follow)) focusSun(GF.x, 0, GF.z); else if (t >= GG && t < T0(SN.zero)) focusSun(0, YI[0], 0); else focusSun(0, 0, -20);

    cars.forEach(o => { o.c.position.x = -700 + (((o.x0 + (o.w ? -1 : 1) * o.v * t) % 1400) + 1400) % 1400; });
    walkers.forEach(o => {
      const x = -250 + (((o.x0 + o.d * o.v * t) % 500) + 500) % 500;
      o.p.position.set(x, LY + 0.1 + Math.abs(Math.sin(t * 6 + o.ph)) * 0.05, o.z); o.p.rotation.y = o.d > 0 ? 0 : Math.PI;
      o.p.visible = !(t >= T0(SN.follow) - 0.05 && Math.abs(x - GF.x) < 6);
    });
    boats.forEach(o => { o.b.position.set(boatX(o, t), 0.4, o.z); o.b.rotation.y = o.v > 0 ? 0 : Math.PI; });

    // ---- tower ----
    tower.visible = !offOn;
    rebuild(curveK(t));
    const sy = towerGrow(t), ry = towerRotY(t), ln = leanK(t);
    _rot.makeRotationY(ry); _sh.set(1, 0, 0, 0, 0, 1, 0, 0, 0, ln, 1, 0, 0, 0, 0, 1); _sc.makeScale(1, sy, 1);
    tower.matrix.copy(_sh).multiply(_rot).multiply(_sc); tower.matrixWorldNeedsUpdate = true;
    const hk = holeK(t);
    fillers.forEach((m, i) => { m.visible = hk < 0.999; m.position.set(0, (i % 2 ? 1 : -1) * 0, 60 * hk * hk); fillMat.opacity = 1 - hk; });
    roofT.visible = t < wn.curve;
    roofRotor.rotation.z = t < T0(SN.splat) ? t * 2.2 : T0(SN.splat) * 2.2 + (t - T0(SN.splat)) * 0.6;
    const tSpin = t < T0(SN.funnel) ? 1.5 : t < T0(SN.turbine) ? 1.5 + 2.5 * prog(t, T0(SN.funnel) + 1.5, 2.5) : 4.0;
    turbines.forEach((o, i) => { o.g.visible = hk > 0.3; o.rot.rotation.y = t * tSpin + i; });
    { const fk = t < T0(SN.solar) ? 'none' : t < T0(SN.solar) + D(SN.solar) + 0.5 ? 'f' + t.toFixed(3) : 'all'; if (fk !== lastFinKey) { lastFinKey = fk; setFins(fk === 'all' ? 1e9 : t); } }
    finMat.emissiveIntensity = t >= T0(SN.solar) && t < T0(SN.office) ? 0.25 + 0.45 * Math.max(0, Math.sin(t * 5)) * prog(t, wn.solar - 0.3, 0.5) : 0.08;
    // power bars in the opening
    barGrp.visible = t >= T0(SN.power) - 0.05 && t < T0(SN.load);
    if (barGrp.visible) {
      const kw = 1 + prog(t, wn.dbl, 0.8, ease.out), kp = 1 + 7 * prog(t, wn.eight - 0.5, 1.0, ease.back);
      windBar.scale.y = 0.85 * kw; powBar.scale.y = 0.85 * kp;
    }

    // ---- wind streaks ----
    const mode = streakMode(t);
    streaks.forEach((o, n) => {
      if (!mode) { o.m.visible = false; return; }
      const rate = mode === 'hook' ? 0.24 : mode === 'funnel' ? 0.16 : 0.18;
      const p = (o.ph + t * rate * (0.85 + 0.3 * o.r3)) % 1;
      if (mode === 'hook' && t < 0.05) { o.m.visible = false; return; }
      let P = streakPos(o, p, mode), Q = streakPos(o, Math.min(0.999, p + 0.01), mode);
      o.m.visible = true; o.m.position.copy(P); if (Q.distanceTo(P) > 1e-3) o.m.lookAt(Q);
      const fadeIn = clamp(p / 0.06), fadeOut = clamp((1 - p) / 0.08);
      o.m.scale.setScalar(Math.max(0.05, Math.min(fadeIn, fadeOut)));
      if (mode === 'funnel' && o.tgt >= 0 && p > 0.62 && p < 0.676) o.m.scale.z *= 1.6;
    });

    // ---- arrows ----
    arrows.forEach((a, n) => {
      const k = t >= T0(SN.load) && t < T0(SN.solar) ? prog(t, T0(SN.load) + 0.1 + n * 0.08, 0.4, ease.back) * (1 - prog(t, wn.letting, 0.6)) : 0;
      a.visible = k > 0.01; if (!a.visible) return;
      a.scale.setScalar(Math.max(0.01, k)); a.position.set(-18 + (n % 3) * 18, 50 + n * 52, -60 - 4 * Math.sin(t * 6 + n) + 8 * (1 - k));
    });

    // ---- office ----
    office.visible = offOn;
    if (offOn) {
      pipes.forEach(o => { o.m.material.emissiveIntensity = 0.15 + 0.8 * Math.max(0, Math.sin(t * 4 - o.z * 0.55)); });
      flakes.forEach((f, i) => { const y = OY + 4.0 - ((f.ph + t * f.v * 0.25) % 1) * 3.6; _o.position.set(f.x + 0.2 * Math.sin(t * 1.5 + f.ph * 6), y, f.z); _o.rotation.set(t + i, t * 0.7, 0); _o.scale.setScalar(1); _o.updateMatrix(); flakeIM.setMatrixAt(i, _o.matrix); });
      flakeIM.instanceMatrix.needsUpdate = true;
      workers.forEach((p, i) => { p.children[1].position.y = 1.5 + 0.03 * Math.sin(t * 3 + i); p.rotation.y = 0.2 * Math.sin(t * 0.8 + i); });
    }

    // ---- gauge + energy bars ----
    gauge.visible = ebars.visible = t >= T0(SN.zero) - 0.01 && t < T0(SN.finale);
    if (gauge.visible) {
      // value 100 -> towards 0, stops short around 42 (58% less), wobbles
      const v = 100 - 68 * prog(t, T0(SN.zero) + 0.4, 1.6, ease.out) + 10 * prog(t, wn.quite - 0.4, 0.8, ease.inOut) + 1.5 * Math.sin(t * 9) * prog(t, wn.quite - 0.4, 0.5);
      needle.rotation.z = Math.PI / 2 - Math.PI * v / 100;
      const kb = prog(t, T0(SN.less) + 0.1, 0.7, ease.back), ks = prog(t, wn.n58 - 0.3, 1.0, ease.inOut);
      typBar.scale.y = Math.max(0.01, 34 * kb); typBar.visible = kb > 0.01;
      ourBar.scale.y = Math.max(0.01, 34 * kb * (1 - 0.58 * ks)); ourBar.visible = kb > 0.01;
    }

    // ---- Gus ----
    let gOn = false;
    wand.visible = false; bubIM.visible = false;
    if (t >= GG && t < T0(SN.zero)) {
      gOn = true; gus.scale.setScalar(1); wand.visible = true; fold();
      const P = gusPath(t), walking = t < T1(SN.gag1) - 0.2;
      gus.position.set(P.x, P.y + (walking ? Math.abs(Math.sin((t - GG) * 9)) * 0.06 : 0), P.z);
      gus.rotation.set(0, -Math.PI / 2, 0);
      if (t < G2) head.rotation.set(0, 0.25 * Math.sin(t * 4), 0.12 * Math.sin(t * 9) * walking);
      else head.rotation.set(0, 0.1 * Math.sin(t * 2), 0.18 * prog(t, G2, 0.4) + 0.04 * Math.sin(t * 5));
      if (t >= G2) {
        gus.updateMatrixWorld(true);
        const R = new THREE.Vector3(); ring.getWorldPosition(R);
        bubIM.visible = true;
        bubs.forEach((b, i) => {
          const ts = G2 + 0.3 + (i / NB) * (T0(SN.zero) - G2 - 0.3) * 1.1, a = t - ts;
          if (a < 0 || a > 6) { bubIM.setMatrixAt(i, ZERO); return; }
          const r = 0.05 + Math.min(a, 0.5) * (0.35 + b.r3 * 0.6);
          _o.position.set(R.x + (b.r1 - 0.85) * a * 1.7 + 0.25 * Math.sin(a * 3 + b.ph), R.y + (b.r2 - 0.35) * a * 1.6 + 0.2 * Math.sin(a * 2.2 + b.ph), R.z + a * b.v);
          _o.rotation.set(0, 0, 0); _o.scale.setScalar(r); _o.updateMatrix(); bubIM.setMatrixAt(i, _o.matrix);
        });
        bubIM.instanceMatrix.needsUpdate = true;
      }
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true; gus.scale.setScalar(1);
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(GFT).add(V3(-2.0 * (1 - landK), 0.5 * Math.sin(landK * Math.PI), 0.3 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.02 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const fA = t => lerp(-1.06, -0.93, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [Math.cos(a), Math.sin(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');

  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { const end = t >= T0(SN.follow) ? 0.55 : 1, hk = t < T0(1) ? 1.6 : 1; cam.rotateY(end * hk * (0.012 * Math.sin(t * 4.7) + 0.005 * Math.sin(t * 11.3))); cam.rotateX(end * hk * (0.01 * Math.sin(t * 5.9 + 1) + 0.003 * Math.sin(t * 13.1))); if (t < T0(1)) cam.rotateZ(0.07 * Math.sin(t * 3.0)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  const hookPos = cat([[-340, 3.0, -114.5], [-255, 3.4, -114.5], [-175, 4.5, -114], [-115, 13, -112], [-78, 34, -106], [-60, 58, -92]]);
  const hookLook = cat([[-250, 3.6, -113], [-160, 6, -108], [-80, 14, -96], [-30, 60, -40], [0, 150, 0], [0, 175, 0]]);
  const fr = (y, k = 1) => zf(0, y, k);
  dir
    // S0 hook: skim the river toward the shore as the glass tower shoots up and the wind races past
    .follow(T0(0), (t, u) => { const k = ease.cruise(u); return { pos: hookPos.getPoint(k).toArray(), look: hookLook.getPoint(k).toArray() }; }, { fov: 74 })
    // S1-S2 down from the rooftop turbine to the flat face the wind slams into
    .follow(T0(1), (t, u) => {
      const k = ease.cruise(u), a = lerp(-1.3, 0.05, k), R = lerp(36, 90, k);
      return { pos: [Math.sin(a) * R + 8, lerp(334, 150, k), -Math.cos(a) * R - 20], look: [0, lerp(322, 165, k), lerp(0, -28, k)] };
    }, { fov: 64 })
    // S3-S4 high three-quarter: the tower turns to face the wind, then curves its front (ending side-on)
    .follow(T0(3), (t, u) => { const k = ease.cruise(u), a = lerp(-0.45, -1.6, k), R = lerp(215, 175, k); return { pos: [Math.sin(a) * R, lerp(260, 150, k), -Math.cos(a) * R], look: [0, lerp(190, 150, k), 0] }; }, { fov: 62 })
    // S5 front view rising as the openings punch through
    .follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(85, 25, k), lerp(55, 235, k), lerp(-130, -95, k)], look: [0, lerp(95, 215, k), 0] }; }, { fov: 62 })
    // S6 close by the lower east opening as the funnelled wind shoots in
    .follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(90, 33, k), lerp(70, 102, k), lerp(-100, -30, k)], look: [lerp(0, 14, k), lerp(125, 105, k), lerp(-12, -4, k)] }; }, { fov: 64 })
    // S7-S8 inside the opening beside the whirling turbine and the power bars
    .follow(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(8.6, 9.2, k), lerp(101.2, 103.4, k), lerp(-8.5, 6.5, k)], look: [lerp(14.5, 17, k), lerp(105, 104, k), lerp(0.5, -2, k)] }; }, { fov: 70 })
    // S9 low and wide: wind load arrows push, the tower leans, then air slips through and it straightens
    .follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(150, 195, k), lerp(20, 70, k), lerp(-170, -60, k)], look: [0, lerp(130, 170, k), 0] }; }, { fov: 64 })
    // S10 climb close beside the front as the solar fins slide out
    .follow(T0(10), (t, u) => { const k = ease.cruise(u), y = lerp(28, 92, k); return { pos: [lerp(60, 50, k), y, lerp(-68, -58, k)], look: [-6, y + 14, fr(y + 14) - 2] }; }, { fov: 64 })
    // S11 inside an office: chilled ceilings
    .follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-19, -9, k), OY + lerp(1.7, 1.5, k), lerp(9.5, 6.5, k)], look: [lerp(-4, 6, k), OY + lerp(3.0, 2.2, k), lerp(-2, -8, k)] }; }, { fov: 70 })
    // S12 low in the opening, backing away ahead of Gus as he waddles in with his wand
    .follow(T0(12), (t, u) => { const g = gusPath(t); return { pos: [GO.x + 1.1 + 0.3 * Math.sin(u * 5), GO.y + lerp(0.7, 1.5, u), g.z + lerp(3.9, 2.8, u)], look: [GO.x - 0.2 - 0.6 * Math.sin(u * 3), GO.y + lerp(0.6, 1.0, u), g.z - 1.5] }; }, { fov: 58, push: 0, drift: 0 })
    // S13 outside the back of the opening: the bubbles stream past the camera over the city
    .follow(T0(13), (t, u) => { const k = ease.cruise(u), g = gusPath(t); return { pos: [GO.x + lerp(1.2, 1.5, k), GO.y + lerp(1.1, 1.6, k), g.z + lerp(3.3, 4.6, k)], look: [GO.x - lerp(0.1, 0.5, k), GO.y + lerp(0.9, 1.1, k), g.z - 1.0] }; }, { fov: 64 })
    // S14-S15 low across the plaza: the gauge stops short of zero, then the energy bars
    .follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-46, 36, k), lerp(12, 26, k), lerp(-92, -112, k)], look: [lerp(-24, 12, k), lerp(19, 42, k), lerp(-62, -40, k)] }; }, { fov: 64 })
    // S16 rise up the finished tower to its curved crown
    .follow(T0(16), (t, u) => { const k = ease.cruise(u), y = lerp(15, 318, k); return { pos: [lerp(80, 66, k), y, lerp(-120, -110, k)], look: [0, lerp(70, 300, k), 0] }; }, { fov: 64 })
    // S17 golden hour sweep from over the river
    .follow(T0(17), (t, u) => { const k = ease.cruise(u), a = lerp(-0.75, 0.15, k), R = lerp(400, 330, k); return { pos: [Math.sin(a) * R, lerp(55, 120, k), -Math.cos(a) * R], look: [0, 165, 0] }; }, { fov: 58 })
    // S18 Gus on the bollard, camera gliding toward him from over the river
    .follow(T0(18), (t, u) => {
      const d = lerp(8.75, 8.45, clamp((t - T0(18)) / (END - T0(18)))), cy = GFT.y + 2.35;
      const [dx, dz] = camDirF(t);
      return { pos: [GFT.x + dx * d, cy, GFT.z + dz * d], look: [GFT.x, cy, GFT.z] };
    }, { fov: 34, push: 0, drift: 0 });

  dir.punch([wn.n71, wn.slams, wn.face3, wn.wing, wn.four, wn.twice, wn.eight, wn.shoves, wn.solar, wn.river, wn.zero, wn.n58, wn.n310, T0(17) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.slams, type: 'thud' }, { t: wn.four + 0.4, type: 'thud' }, { t: wn.eight, type: 'ding' }, { t: wn.river, type: 'ding' }, { t: T0(17) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const blocked = (p, t) => {
    const offOn = t >= T0(SN.office) && t < GG;
    if (p.y < LY + 0.4) return 'ground';
    for (const b of occB) if (t >= b[6] && t < b[7] && p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5]) return 'box';
    if (offOn) { if (!(p.x > -22.5 && p.x < 22.5 && p.z > -12.6 && p.z < 12.6 && p.y > OY + 0.3 && p.y < OY + 3.9)) return 'office'; }
    else {
      const ry = towerRotY(t), l = p.clone().applyAxisAngle(V3(0, 1, 0), -ry), k = curveK(t), top = HT * towerGrow(t);
      if (Math.abs(l.x) < W / 2 + 1 && p.y < top + 16 && l.z > zf(l.x, p.y, k) - 1 && l.z < zb(l.x, p.y, k) + 1) {
        const inOpen = holeK(t) > 0.5 && YI.some(yi => Math.abs(p.y - yi) < HO - 0.4) && OX.some(o => l.x > o[0] + 0.4 && l.x < o[1] - 0.4);
        if (!inOpen) return 'tower';
        if (OC.some(xc => Math.hypot(l.x - xc, l.z) < 4.3)) return 'turbine';
        if (barGrp.visible && l.x > 17.8 && l.z > -3 && l.z < 2) return 'bars';
      }
    }
    for (const o of boats) { const x = boatX(o, t); if (Math.abs(p.x - x) < o.L / 2 + 1 && Math.abs(p.z - o.z) < 5 && p.y < 7) return 'boat'; }
    if (gus.visible && p.distanceTo(gus.position) < 1.0) return 'gus';
    for (const o of treeList) if (Math.abs(p.x - o.x) < 3.5 && Math.abs(p.z - o.z) < 3.5 && p.y < LY + o.h + 1.5) return 'tree';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`pearl-river-tower: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`pearl-river-tower: camera check done, ${nBlk} blocked samples`);
  // Gus ending framing measure (portrait 9:16): body width, body centre, head top, feet
  {
    const body = gus.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.5);
    const headM = head.children.find(c => c.geometry && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.27);
    const legs = gus.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry');
    const aspect = 9 / 16, ext = m => { const pos = m.geometry.attributes.position, v = V3(0, 0, 0); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { x0, x1, y0, y1 }; };
    for (const t of [T0(SN.follow) + 0.8, (T0(SN.follow) + END) / 2, END - 0.04]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf = camera.fov, la = camera.aspect; camera.aspect = aspect; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / aspect)); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
      const b = ext(body), h = ext(headM), l = legs.map(ext);
      const pct = y => ((1 - y) / 2 * 100).toFixed(1);
      const toCam = V3(camera.position.x - gus.position.x, 0, camera.position.z - gus.position.z).normalize(), fwd = V3(1, 0, 0).applyEuler(gus.rotation);
      console.error(`pearl-river-tower: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
