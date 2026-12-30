// Roman insula (apartment block), as preserved at Ostia (House of Diana). Hook over crowds at a walled city,
// one house each fills it, no room, stack into an insula, timber + rubble fire/collapse risk, brick-faced concrete,
// the seventy-foot height cap, street shops with mezzanines, the courtyard + windows, a cutaway showing the best
// flat on the first floor, water carried up the stairs, cheaper rooms higher up, Gus hauling water and becoming the
// lift, Ostia's ruins today, the rebuilt House of Diana, golden reveal, Gus on the kerb.
// One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, brickTex, plasterTex, woodTex, paveTex, groundTex, tileTex, facadeTex, uvBox, meshBox, instBoxes, crowd, withFollow, placeHud, headPivot } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const SN = { hook: 0, naive: 1, noroom: 2, stack: 3, fire: 4, brick: 5, law: 6, shops: 7, mezz: 8, court: 9, twist: 10, water: 11, cheap: 12, gag1: 13, gag2: 14, ostia: 15, finale: 16, reveal: 17, follow: 18 };

  // ---------------- constants ----------------
  const LH = [4.6, 4.2, 3.6, 3.3, 3.0];                       // storey heights: shops, piano nobile, then smaller
  const LB = [0]; for (let k = 1; k <= 5; k++) LB.push(LB[k - 1] + LH[k - 1]);   // nominal bases: 0,4.6,8.8,12.4,15.7,18.7
  const TOP = LB[5];
  const N = V3(0, 0, -900), RR = 80;                         // the naive walled city (hook)
  const DX = 82;                                             // cutaway diorama: x 75..89, z -45..-38
  const occB = [];                                           // camera no-go boxes [x0,y0,z0,x1,y1,z1,tFrom,tTo]
  const rodGeo = new THREE.BoxGeometry(1, 1, 1); rodGeo.translate(0, 0.5, 0);
  const UPV = V3(0, 1, 0), _dv = V3(0, 0, 0);
  const setRod = (m, A, B) => { _dv.subVectors(B, A); const len = _dv.length(); if (len < 1e-4) { m.visible = false; return; } m.visible = true; m.position.copy(A); m.quaternion.setFromUnitVectors(UPV, _dv.multiplyScalar(1 / len)); m.scale.set(m.userData.r ?? 0.05, len, m.userData.r ?? 0.05); };
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), _o = new THREE.Object3D();

  // ---------------- materials ----------------
  const bT = brickTex(3); const brickMat = new THREE.MeshStandardMaterial({ map: bT, roughness: 0.92 });
  const bT2 = brickTex(5, [196, 128, 80]); const brickMat2 = new THREE.MeshStandardMaterial({ map: bT2, roughness: 0.92 });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xd9a477, roughness: 0.9 });
  const fT = facadeTex(10); const facMat = new THREE.MeshStandardMaterial({ map: fT, roughness: 0.9 });
  const fT2 = facadeTex(11, [214, 160, 104]); const facMat2 = new THREE.MeshStandardMaterial({ map: fT2, roughness: 0.9 });
  const plMat = new THREE.MeshStandardMaterial({ map: plasterTex(4), roughness: 0.95 });
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex(6), roughness: 0.85 });
  const shutMat = new THREE.MeshStandardMaterial({ map: woodTex(12, [128, 86, 52]), roughness: 0.85 });
  const winMat = kit.mat(0x3d3029);
  const tlT = tileTex(9); const roofMat = new THREE.MeshStandardMaterial({ map: tlT, roughness: 0.85 });
  const pvT = paveTex(7); pvT.repeat.set(300 / 5, 260 / 5); const paveMat = new THREE.MeshStandardMaterial({ map: pvT, roughness: 0.95 });
  const gT = groundTex(8); gT.repeat.set(600, 600); const groundMat = new THREE.MeshStandardMaterial({ map: gT, roughness: 1 });
  const stoneMat = kit.mat(0xd8cdb8, { roughness: 0.95 });
  const roadMat = kit.mat(0x9a9284, { roughness: 0.95 });
  const concMat = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (g, w, h) => { const r = rnd(41); g.fillStyle = '#9d978c'; g.fillRect(0, 0, w, h); for (let n = 0; n < 260; n++) { const v = 120 + r() * 60; g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.beginPath(); g.arc(r() * w, r() * h, 2 + r() * 4, 0, 7); g.fill(); } }), roughness: 0.95 });
  const timberT = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#e8dcc2'; g.fillRect(0, 0, w, h); g.fillStyle = '#6b4a2e'; for (const x of [0, 60, 120]) g.fillRect(x, 0, 8, h); g.fillRect(0, 0, w, 8); g.fillRect(0, 120, w, 8); g.save(); g.translate(8, 8); g.rotate(0.85); g.fillRect(0, 0, 80, 7); g.restore(); g.fillStyle = '#4a3a30'; g.fillRect(78, 40, 26, 34); });
  const timberMat = new THREE.MeshStandardMaterial({ map: timberT, roughness: 0.9 });
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x5aa6c8, roughness: 0.2, metalness: 0.1, emissive: 0x0d2a38 });

  // ---------------- ground, city paving, hills ----------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), groundMat); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.3; ground.receiveShadow = true; scene.add(ground);
  meshBox(scene, new THREE.BoxGeometry(300, 0.3, 260), paveMat, [0, -0.11, 0], false);
  { const gT2 = canvasTex(256, 256, (g, w, h) => { const r = rnd(12); for (let y = 0; y < h; y += 16) { g.fillStyle = (y / 16) % 2 ? '#94a85a' : '#be955a'; g.fillRect(0, y, w, 16); } for (let n = 0; n < 900; n++) { g.fillStyle = r() > 0.5 ? 'rgba(70,90,40,0.35)' : 'rgba(230,210,150,0.3)'; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); } }); gT2.repeat.set(110, 110); meshBox(scene, new THREE.BoxGeometry(700, 0.3, 700), new THREE.MeshStandardMaterial({ map: gT2, roughness: 1 }), [N.x, -0.15, N.z], false); }
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x8a9a6a, roughness: 1, flatShading: true });
  const rH = rng(91);
  for (let n = 0; n < 26; n++) { const a = n / 26 * Math.PI * 2, R = 520 + rH() * 200; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), hillMat); m.scale.set(160 + rH() * 140, 30 + rH() * 40, 120 + rH() * 80); m.position.set(Math.cos(a) * R, -6, Math.sin(a) * R); scene.add(m); }
  for (let n = 0; n < 20; n++) { const a = n / 20 * Math.PI * 2, R = 300 + rH() * 120; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), hillMat); m.scale.set(120 + rH() * 90, 25 + rH() * 25, 90 + rH() * 60); m.position.set(N.x + Math.cos(a) * R, -5, N.z + Math.sin(a) * R); scene.add(m); }

  // ---------------- pines (umbrella pines + cypresses), instanced ----------------
  const pineList = [], cypList = [];
  const rP = rng(17);
  for (let z = -51; z <= -24; z += 6.5) for (const x of [-22.5, 22.5]) pineList.push({ x: x + (rP() - 0.5) * 2, z, h: 9 + rP() * 3 });
  for (const x of [-12, 12]) pineList.push({ x, z: -51.5, h: 10 });
  for (let n = 0; n < 60; n++) { const a = rP() * Math.PI * 2, R = 95 + rP() * 120; const x = N.x + Math.cos(a) * R, z = N.z + Math.sin(a) * R; if (Math.abs(x) < 34 && z < N.z - 60) continue; (rP() < 0.5 ? pineList : cypList).push({ x, z, h: 8 + rP() * 5 }); }
  for (let n = 0; n < 50; n++) { const x = -170 + rP() * 340, z = (rP() < 0.5 ? -1 : 1) * (140 + rP() * 60); pineList.push({ x, z, h: 9 + rP() * 4 }); }
  {
    const trunkG = new THREE.CylinderGeometry(0.25, 0.4, 1, 6); trunkG.translate(0, 0.5, 0);
    const capG = new THREE.IcosahedronGeometry(1, 1);
    const tr = new THREE.InstancedMesh(trunkG, kit.mat(0x7a5a3e), pineList.length + cypList.length);
    const cap = new THREE.InstancedMesh(capG, new THREE.MeshStandardMaterial({ color: 0x4f6e3a, roughness: 1, flatShading: true }), pineList.length);
    const cyp = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 7).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x35532f, roughness: 1, flatShading: true }), Math.max(1, cypList.length));
    let ti = 0;
    pineList.forEach((o, i) => { _o.position.set(o.x, 0, o.z); _o.rotation.set(0, 0, 0); _o.scale.set(1, o.h, 1); _o.updateMatrix(); tr.setMatrixAt(ti++, _o.matrix); _o.position.set(o.x, o.h + 0.4, o.z); _o.rotation.set(0, i, 0); _o.scale.set(4.6, 1.5, 4.6); _o.updateMatrix(); cap.setMatrixAt(i, _o.matrix); });
    cypList.forEach((o, i) => { _o.position.set(o.x, 0, o.z); _o.rotation.set(0, 0, 0); _o.scale.set(0.6, 2, 0.6); _o.updateMatrix(); tr.setMatrixAt(ti++, _o.matrix); _o.position.set(o.x, 1, o.z); _o.scale.set(1.5, o.h, 1.5); _o.updateMatrix(); cyp.setMatrixAt(i, _o.matrix); });
    [tr, cap, cyp].forEach(m => { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); });
  }

  // ======================= THE NAIVE WALLED CITY (S0-S2) =======================
  const ring = new THREE.Group(); scene.add(ring);
  const wallMat = new THREE.MeshStandardMaterial({ map: brickTex(21, [176, 150, 118]), roughness: 0.95 });
  {
    const segs = [], towers = [];
    for (let n = 0; n < 48; n++) {
      if (n === 36) continue;
      const a = n / 48 * Math.PI * 2;
      segs.push({ p: [N.x + Math.cos(a) * RR, 4, N.z + Math.sin(a) * RR], s: [10.8, 8, 2.4], ry: -(a + Math.PI / 2) });
      if (n % 6 === 0) towers.push({ p: [N.x + Math.cos(a) * RR, 5.25, N.z + Math.sin(a) * RR], s: [4.6, 10.5, 4.6], ry: -(a + Math.PI / 2) });
    }
    towers.push({ p: [N.x - 5.6, 5.5, N.z - RR], s: [4.2, 11, 4.2] }, { p: [N.x + 5.6, 5.5, N.z - RR], s: [4.2, 11, 4.2] });
    segs.push({ p: [N.x, 8, N.z - RR], s: [7.2, 3, 2.6] });
    instBoxes(ring, wallMat, segs); instBoxes(ring, wallMat, towers);
    { const rt = paveTex(17); rt.repeat.set(1.6, 68); meshBox(ring, new THREE.BoxGeometry(8, 0.06, 340), new THREE.MeshStandardMaterial({ map: rt, roughness: 0.95 }), [N.x, 0.05, N.z - RR - 150], false); }   // road to the gate
    meshBox(ring, new THREE.BoxGeometry(8, 0.06, 80), roadMat, [N.x, 0.05, N.z - RR / 2], false);
  }
  // a small forum in the middle (so the empty city is not a blank field)
  {
    meshBox(ring, new THREE.BoxGeometry(26, 0.1, 26), roadMat, [N.x, 0.05, N.z], false);
    const cols = [];
    for (let k = 0; k < 9; k++) for (const s of [-1, 1]) { cols.push({ p: [N.x - 10 + k * 2.5, 2.5, N.z + 10 * s], s: [0.7, 5, 0.7] }); if (k > 0 && k < 8) cols.push({ p: [N.x + 10 * s, 2.5, N.z - 10 + k * 2.5], s: [0.7, 5, 0.7] }); }
    instBoxes(ring, stoneMat, cols);
    instBoxes(ring, stoneMat, [{ p: [N.x, 5.3, N.z - 10], s: [21, 0.6, 1.2] }, { p: [N.x, 5.3, N.z + 10], s: [21, 0.6, 1.2] }, { p: [N.x - 10, 5.3, N.z], s: [1.2, 0.6, 21] }, { p: [N.x + 10, 5.3, N.z], s: [1.2, 0.6, 21] }]);
    meshBox(ring, uvBox(16, 8, 7, 2, 2), wallMat, [N.x, 4, N.z + 15], true);
    meshBox(ring, uvBox(17, 0.6, 8, 2, 2), roofMat, [N.x, 8.3, N.z + 15], true);
  }
  // houses: pop in from the centre outward
  const rHo = rng(23);
  const houses = [];
  for (let gx = -76; gx <= 76; gx += 8.4) for (let gz = -76; gz <= 76; gz += 8.4) {
    const x = gx + (rHo() - 0.5) * 2.4, z = gz + (rHo() - 0.5) * 2.4, r = Math.hypot(x, z);
    if (r > 72 || r < 15 || (Math.abs(x) < 5 && z < -4)) continue;
    houses.push({ x: N.x + x, z: N.z + z, w: 4.6 + rHo() * 1.8, d: 4.6 + rHo() * 1.8, h: 3 + rHo() * 1.2, ry: (rHo() - 0.5) * 0.3, ord: r + (Math.atan2(z, x) + Math.PI) * 1.2 + rHo() * 6, over: false });
  }
  houses.sort((a, b) => a.ord - b.ord); houses.forEach((o, i) => o.k = i / houses.length);
  const nIn = houses.length;
  for (let n = 0; n < 16; n++) { const a = -Math.PI / 2 + 0.25 + (n / 16) * (Math.PI * 2 - 0.5); houses.push({ x: N.x + Math.cos(a) * RR, z: N.z + Math.sin(a) * RR, w: 4.4, d: 3.6, h: 2.6, ry: -(a + Math.PI / 2), y0: 8, over: true, k: n / 40 }); }
  for (let n = 0; n < 40; n++) { const a = rHo() * Math.PI * 2, R = 88 + rHo() * 14, x = Math.cos(a) * R, z = Math.sin(a) * R; if (Math.abs(x) < 34 && z < -50) continue; houses.push({ x: N.x + x, z: N.z + z, w: 4.4 + rHo() * 1.4, d: 4.4 + rHo() * 1.4, h: 3, ry: rHo(), over: true, k: 0.3 + 0.7 * n / 40 }); }
  const hCols = [0xf1e8d6, 0xe8d2a8, 0xd9b98c, 0xf0e2c8, 0xc99e72];
  const houseIM = instBoxes(ring, new THREE.MeshStandardMaterial({ roughness: 0.9 }), houses.map((o, i) => ({ p: [o.x, 0, o.z], s: [1, 1, 1], c: hCols[i % 5] })));
  const roofGeo4 = new THREE.ConeGeometry(0.75, 1, 4); roofGeo4.rotateY(Math.PI / 4); roofGeo4.translate(0, 0.5, 0);
  const hRoofIM = instBoxes(ring, new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), houses.map((o, i) => ({ p: [o.x, 0, o.z], s: [1, 1, 1], c: [0xb8603e, 0xa9573a, 0xc4704a][i % 3] })), true, roofGeo4);
  const gardenIM = instBoxes(ring, kit.mat(0x7fae58), houses.map(o => ({ p: [o.x, 0, o.z], s: [1, 1, 1] })), false);
  let lastHouseKey = '';
  const setHouses = (kIn, kOver) => {
    const key = kIn.toFixed(3) + '|' + kOver.toFixed(3); if (key === lastHouseKey) return; lastHouseKey = key;
    houses.forEach((o, i) => {
      const kk = o.over ? kOver : kIn;
      const s = ease.back(clamp((kk - o.k) * (o.over ? 5 : 9)));
      if (s < 0.002) { houseIM.setMatrixAt(i, ZERO); hRoofIM.setMatrixAt(i, ZERO); gardenIM.setMatrixAt(i, ZERO); return; }
      const y0 = o.y0 || 0;
      _o.position.set(o.x, y0 + o.h * s / 2, o.z); _o.rotation.set(0, o.ry, 0); _o.scale.set(o.w, o.h * s, o.d); _o.updateMatrix(); houseIM.setMatrixAt(i, _o.matrix);
      _o.position.set(o.x, y0 + o.h * s, o.z); _o.scale.set(o.w * 1.05, 1.8 * s, o.d * 1.05); _o.updateMatrix(); hRoofIM.setMatrixAt(i, _o.matrix);
      if (o.over) gardenIM.setMatrixAt(i, ZERO); else { _o.position.set(o.x + o.w * 0.75, 0.05, o.z); _o.scale.set(o.w * 0.6 * s, 0.1, o.d * 0.9 * s); _o.updateMatrix(); gardenIM.setMatrixAt(i, _o.matrix); }
    });
    houseIM.instanceMatrix.needsUpdate = hRoofIM.instanceMatrix.needsUpdate = gardenIM.instanceMatrix.needsUpdate = true;
  };
  // crowd walking up to the gate, then waiting outside
  const tunic = [0xc96a4a, 0xe8d8b8, 0x6f8fb0, 0xb89a5a, 0x8a5a7a, 0x5f8a5a, 0xd9b04a, 0xf2ece0];
  const NC = 360, rC = rng(31);
  const hookCrowd = crowd(ring, NC, tunic, 31);
  const hcData = [];
  for (let i = 0; i < NC; i++) {
    const row = Math.floor(i / 24), col = i % 24;
    const qx = N.x - 14.4 + col * 1.25 + (rC() - 0.5) * 0.7, qz = N.z - RR - 5 - row * 1.5 + (rC() - 0.5) * 0.8;
    hcData.push({ qx, qz, z0: qz - 2 - Math.pow(rC(), 1.15) * 120, v: 1.2 + rC() * 0.6, ph: rC() * 6 });
  }
  // two ox carts on the road
  const mkCart = (parent, col) => {
    const g = new THREE.Group(); parent.add(g);
    kit.box(g, [3.2, 0.5, 1.7], col, [0, 0.8, 0]); kit.box(g, [3.2, 0.5, 0.1], 0x6b4a2e, [0, 1.3, 0.8]); kit.box(g, [3.2, 0.5, 0.1], 0x6b4a2e, [0, 1.3, -0.8]);
    for (const z of [-0.95, 0.95]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.15, 12), kit.mat(0x5a3e28)); w.rotation.x = Math.PI / 2; w.position.set(0, 0.6, z); w.castShadow = true; g.add(w); }
    for (let k = 0; k < 4; k++) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.12, 0.7, 8), kit.mat(0xc9875a)); a.position.set(-1 + k * 0.65, 1.4, (k % 2 ? 0.3 : -0.3)); a.castShadow = true; g.add(a); }
    kit.box(g, [1.6, 0.9, 0.7], 0x8a7a6a, [2.7, 0.7, 0]); kit.box(g, [0.5, 0.45, 0.4], 0x7a6a5a, [3.6, 1.3, 0]);
    for (const [dx, dz] of [[2.2, 0.25], [2.2, -0.25], [3.2, 0.25], [3.2, -0.25]]) kit.box(g, [0.15, 0.7, 0.15], 0x6a5a4a, [dx, 0, dz]);
    return g;
  };
  const hookCarts = [mkCart(ring, 0x9a6a3e), mkCart(ring, 0x8a5a36)];

  // ======================= THE CITY GRID (ROME / OSTIA) =======================
  const nb = new THREE.Group(); scene.add(nb);              // neighbouring blocks (scale down for the ruin beat)
  const nbRoof = new THREE.Group(); scene.add(nbRoof);
  const nbList = [];
  const rN = rng(55);
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    if ((i === 0 && j === 0) || (i === 0 && j === -1) || (i === 2 && j === -1)) continue;
    nbList.push({ x0: 41 * i - 16, x1: 41 * i + 16, z0: 33 * j - 12, z1: 33 * j + 12, h: [11, 14.6, 18, 15.4, 12.4][Math.floor(rN() * 5)], m: rN() < 0.5 });
  }
  nbList.push({ x0: 66, x1: 75, z0: -45, z1: -21, h: TOP, m: false }, { x0: 89, x1: 98, z0: -45, z1: -21, h: TOP, m: true }, { x0: 75, x1: 89, z0: -38, z1: -21, h: TOP, m: false });
  nbList.forEach(b => {
    const w = b.x1 - b.x0, d = b.z1 - b.z0;
    meshBox(nb, uvBox(w, b.h, d, 3.2, 3.6), b.m ? facMat2 : facMat, [(b.x0 + b.x1) / 2, b.h / 2, (b.z0 + b.z1) / 2], true);
    meshBox(nbRoof, uvBox(w + 0.8, 0.5, d + 0.8, 2, 2), roofMat, [(b.x0 + b.x1) / 2, b.h + 0.25, (b.z0 + b.z1) / 2], true);
    kit.box(nb, [w + 0.3, 0.6, d + 0.3], 0x8a6a50, [(b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2]);   // shop band base
    occB.push([b.x0 - 0.6, -10, b.z0 - 0.6, b.x1 + 0.6, b.h + 1.6, b.z1 + 0.6, 0, 1e9, 'block']);
  });
  // piazza fountain south of the hero block
  meshBox(scene, new THREE.CylinderGeometry(3.2, 3.4, 0.8, 20), stoneMat, [0, 0.4, -40], true);
  meshBox(scene, new THREE.CylinderGeometry(2.9, 2.9, 0.1, 20), waterMat, [0, 0.72, -40], false);
  meshBox(scene, new THREE.CylinderGeometry(0.35, 0.45, 2.2, 10), stoneMat, [0, 1.1, -40], true);
  occB.push([-3.6, -10, -43.6, 3.6, 2.6, -36.4, 0, 1e9, 'fountain']);
  pineList.forEach(o => { if (Math.abs(o.x) < 200 && Math.abs(o.z) < 200) occB.push([o.x - 0.8, -10, o.z - 0.8, o.x + 0.8, o.h, o.z + 0.8, 0, 1e9, 'pine'], [o.x - 4.8, o.h - 1.4, o.z - 4.8, o.x + 4.8, o.h + 2.2, o.z + 4.8, 0, 1e9, 'pinecap']); });
  // front sidewalk with kerb (Gus's final perch)
  meshBox(scene, uvBox(50, 0.25, 2.5, 2, 2), new THREE.MeshStandardMaterial({ map: brickTex(33, [190, 170, 140]), roughness: 0.95 }), [0, 0.125, -13.25], false);
  kit.box(scene, [50, 0.27, 0.3], 0xcfc4ae, [0, 0, -14.4]);

  // ======================= THE HERO INSULA =======================
  const hero = new THREE.Group(); scene.add(hero);
  const lvl = [];
  for (let k = 0; k < 5; k++) { const g = new THREE.Group(); g.position.y = LB[k]; hero.add(g); lvl.push(g); }
  const WINGS = [[-16, 16, -12, -4], [-16, 16, 4, 12], [-16, -6, -4, 4], [6, 16, -4, 4]];
  for (let k = 1; k < 5; k++) {
    WINGS.forEach(([x0, x1, z0, z1], wi) => meshBox(lvl[k], uvBox(x1 - x0, LH[k], z1 - z0, 2, 2), wi % 2 ? brickMat : brickMat2, [(x0 + x1) / 2, LH[k] / 2, (z0 + z1) / 2], true));
    // string course on the outer faces
    instBoxes(lvl[k], bandMat, [{ p: [0, 0.1, -12.06], s: [32.3, 0.22, 0.2] }, { p: [0, 0.1, 12.06], s: [32.3, 0.22, 0.2] }, { p: [-16.06, 0.1, 0], s: [0.2, 0.22, 24.3] }, { p: [16.06, 0.1, 0], s: [0.2, 0.22, 24.3] }], false);
  }
  // level 0: shops on the front, closed shop doors on the other sides, a portico round the courtyard
  meshBox(lvl[0], uvBox(32, LH[0], 6, 2, 2), brickMat, [0, LH[0] / 2, 9], true);
  meshBox(lvl[0], uvBox(8, LH[0], 12, 2, 2), brickMat2, [-12, LH[0] / 2, 0], true);
  meshBox(lvl[0], uvBox(8, LH[0], 12, 2, 2), brickMat2, [12, LH[0] / 2, 0], true);
  const SHX = [-13.333, -8, -2.667, 2.667, 8, 13.333], OPW = 3.6, DOORH = 3.0;
  {
    const piers = [], lint = [], parts = [], smallW = [];
    const edges = [-16, -10.667, -5.333, 0, 5.333, 10.667, 16];
    edges.forEach((x, i) => { const a = i === 0 ? x : x - 0.866, b = i === 6 ? x : x + 0.866; piers.push({ p: [(a + b) / 2, LH[0] / 2, -11.7], s: [b - a, LH[0], 0.6] }); });
    SHX.forEach(cx => { lint.push({ p: [cx, (DOORH + LH[0]) / 2, -11.7], s: [OPW, LH[0] - DOORH, 0.6] }); smallW.push({ p: [cx, 3.85, -12.03], s: [1.1, 0.65, 0.06] }); });
    edges.slice(1, 6).forEach(x => parts.push({ p: [x, LH[0] / 2, -8.85], s: [0.3, LH[0], 5.1] }));
    instBoxes(lvl[0], brickMat, piers); instBoxes(lvl[0], brickMat, lint); instBoxes(lvl[0], plMat, parts); instBoxes(lvl[0], winMat, smallW, false);
    meshBox(lvl[0], new THREE.BoxGeometry(32, LH[0], 0.3), plMat, [0, LH[0] / 2, -6.15], true);           // shop back wall
    meshBox(lvl[0], uvBox(31.8, 0.12, 5.1, 1.5, 1.5), woodMat, [0, 0.06, -8.85], false);              // shop floors
    // courtyard portico piers + beams
    const cp = [];
    for (const x of [-6, -3, 0, 3, 6]) for (const z of [-4, 4]) cp.push({ p: [x, LH[0] / 2, z], s: [0.7, LH[0], 0.7] });
    for (const x of [-6, 6]) cp.push({ p: [x, LH[0] / 2, 0], s: [0.7, LH[0], 0.7] });
    cp.push({ p: [0, LH[0] - 0.3, -4], s: [12.7, 0.6, 0.6] }, { p: [0, LH[0] - 0.3, 4], s: [12.7, 0.6, 0.6] }, { p: [-6, LH[0] - 0.3, 0], s: [0.6, 0.6, 8.7] }, { p: [6, LH[0] - 0.3, 0], s: [0.6, 0.6, 8.7] });
    instBoxes(lvl[0], brickMat2, cp);
    meshBox(lvl[0], new THREE.BoxGeometry(16, 0.06, 12), stoneMat, [0, 0.05, 0], false);
    // closed shop doors + small windows on the other three sides
    const doors = [], dw = [];
    for (const z of [-9, -4.5, 0, 4.5, 9]) for (const s of [-1, 1]) { doors.push({ p: [16.06 * s, 1.5, z], s: [0.12, 3.0, 3.0] }); dw.push({ p: [16.04 * s, 3.85, z], s: [0.06, 0.6, 1.0] }); }
    SHX.forEach(x => { doors.push({ p: [x, 1.5, 12.06], s: [3.0, 3.0, 0.12] }); dw.push({ p: [x, 3.85, 12.04], s: [1.0, 0.6, 0.06] }); });
    instBoxes(lvl[0], shutMat, doors, false); instBoxes(lvl[0], winMat, dw, false);
  }
  // shop contents: counters + jars in every shop, a full mezzanine in the hero shop (index 3)
  const jarGeo = new THREE.CylinderGeometry(0.2, 0.12, 0.7, 8); jarGeo.translate(0, 0.35, 0);
  const shopStuff = new THREE.Group(); lvl[0].add(shopStuff);
  {
    const counters = [], jars = [], shelves = [];
    SHX.forEach((cx, i) => {
      counters.push({ p: [cx - 0.8, 0.5, -10.7], s: [1.9, 1.0, 0.6] }, { p: [cx - 1.55, 0.5, -10.0], s: [0.5, 1.0, 1.5] });
      for (let k = 0; k < 4; k++) jars.push({ p: [cx - 1.5 + k * 0.45, 1.0, -10.7], s: [1, 1, 1], c: [0xc9875a, 0xb8764a, 0xd9a070][k % 3] });
      for (let k = 0; k < 5; k++) jars.push({ p: [cx - 1.3 + k * 0.55, 0.0, -6.7], s: [1.3, 1.3, 1.3], c: 0xc07a4e });
      shelves.push({ p: [cx, 1.9, -6.45], s: [3.4, 0.1, 0.45] });
      for (let k = 0; k < 6; k++) jars.push({ p: [cx - 1.4 + k * 0.56, 1.95, -6.45], s: [0.7, 0.6, 0.7], c: [0xe8d2a8, 0x9a6a4a, 0x6f8fa0][k % 3] });
    });
    instBoxes(shopStuff, stoneMat, counters); instBoxes(shopStuff, woodMat, shelves, false);
    instBoxes(shopStuff, new THREE.MeshStandardMaterial({ roughness: 0.8 }), jars, true, jarGeo);
    SHX.forEach((cx, i) => { if (i !== 3) { const p = kit.person(shopStuff, [cx + 0.4, 0, -9.6]); p.rotation.y = Math.PI / 2; p.children[0].material = kit.mat(tunic[i]); } });
  }
  // shop shutters (one board panel per opening)
  const shopShut = SHX.map(cx => { const m = meshBox(lvl[0], new THREE.BoxGeometry(OPW, DOORH, 0.1), shutMat, [cx, DOORH / 2, -12.08], false); return m; });
  // hero shop mezzanine (back half), ladder, bed, shopkeeper, lamp
  const HS = SHX[3], MZY = 2.6;
  const mezz = new THREE.Group(); lvl[0].add(mezz);
  meshBox(mezz, uvBox(4.9, 0.15, 2.9, 1.2, 1.2), woodMat, [HS, MZY + 0.075, -7.75], true);
  for (const x of [HS - 2.3, HS + 2.3]) kit.box(mezz, [0.14, MZY, 0.14], 0x6b4a2e, [x, 0, -9.15]);
  kit.box(mezz, [4.9, 0.08, 0.08], 0x6b4a2e, [HS, MZY + 0.9, -9.15]);
  for (let x = HS - 2.3; x <= HS + 2.31; x += 0.5) kit.box(mezz, [0.05, 0.9, 0.05], 0x6b4a2e, [x, MZY + 0.15, -9.15]);
  kit.box(mezz, [1.9, 0.4, 1.0], 0xf2ece0, [HS - 1.0, MZY + 0.15, -7.4]);           // bed
  kit.box(mezz, [0.5, 0.18, 0.8], 0xffffff, [HS - 1.75, MZY + 0.55, -7.4]);
  kit.box(mezz, [1.3, 0.12, 0.98], 0xb85a3a, [HS - 0.6, MZY + 0.55, -7.4]);           // blanket
  kit.box(mezz, [0.6, 0.6, 0.5], 0x8a6a4a, [HS + 1.2, MZY + 0.15, -6.7]);             // chest
  const ladder = new THREE.Group(); ladder.position.set(HS + 1.4, 0, -9.35); ladder.rotation.x = -0.22; mezz.add(ladder);
  for (const x of [-0.28, 0.28]) kit.box(ladder, [0.08, MZY + 1.0, 0.08], 0x7a5a3a, [x, 0, 0]);
  for (let y = 0.3; y < MZY + 0.9; y += 0.36) kit.box(ladder, [0.56, 0.05, 0.06], 0x7a5a3a, [0, y, 0]);
  const keeper = kit.person(lvl[0], [HS + 0.6, 0, -9.9]); keeper.children[0].material = kit.mat(0x5f8a5a);
  const shopLight = new THREE.PointLight(0xffc070, 0, 9, 1.4); shopLight.position.set(HS, 3.6, -9.5); lvl[0].add(shopLight);
  { const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), kit.mat(0xfff0c0, { emissive: 0xffc060 })); lamp.position.set(HS - 0.4, 3.9, -10.4); lvl[0].add(lamp); }

  // windows: dark panel + flat arch + sill + two shutter leaves, per level (instanced so the shutters can swing)
  const WW = [0, 1.3, 1.1, 0.9, 0.75], WH = [0, 2.0, 1.6, 1.3, 1.0], WS = [0, 1.0, 0.9, 0.8, 0.7];
  const facades = [
    { n: [0, -1], fixed: -12, along: 'x', list: [-14.4, -11.2, -8, -4.8, -1.6, 1.6, 4.8, 8, 11.2, 14.4] },
    { n: [0, 1], fixed: 12, along: 'x', list: [-14.4, -11.2, -8, -4.8, -1.6, 1.6, 4.8, 8, 11.2, 14.4] },
    { n: [-1, 0], fixed: -16, along: 'z', list: [-9.6, -6.4, -3.2, 0, 3.2, 6.4, 9.6] },
    { n: [1, 0], fixed: 16, along: 'z', list: [-9.6, -6.4, -3.2, 0, 3.2, 6.4, 9.6] },
    { n: [0, 1], fixed: -4, along: 'x', list: [-4.5, -1.5, 1.5, 4.5], court: true },
    { n: [0, -1], fixed: 4, along: 'x', list: [-4.5, -1.5, 1.5, 4.5], court: true },
    { n: [1, 0], fixed: -6, along: 'z', list: [-2.4, 0, 2.4], court: true },
    { n: [-1, 0], fixed: 6, along: 'z', list: [-2.4, 0, 2.4], court: true },
  ];
  const shutters = [];                                       // per level: {im, wins:[{C,n,t,w,h,delay}]}
  for (let k = 1; k < 5; k++) {
    const wins = [], panels = [], arches = [], sills = [];
    facades.forEach(f => f.list.forEach(a => {
      const n = V3(f.n[0], 0, f.n[1]), tv = f.along === 'x' ? V3(1, 0, 0) : V3(0, 0, 1);
      const C = f.along === 'x' ? V3(a, WS[k] + WH[k] / 2, f.fixed) : V3(f.fixed, WS[k] + WH[k] / 2, a);
      const w = WW[k], h = WH[k];
      const sz = f.along === 'x' ? [w, h, 0.06] : [0.06, h, w];
      panels.push({ p: C.clone().addScaledVector(n, 0.03).toArray(), s: sz });
      arches.push({ p: C.clone().addScaledVector(n, 0.05).add(V3(0, h / 2 + 0.13, 0)).toArray(), s: f.along === 'x' ? [w + 0.4, 0.26, 0.1] : [0.1, 0.26, w + 0.4] });
      sills.push({ p: C.clone().addScaledVector(n, 0.1).add(V3(0, -h / 2 - 0.05, 0)).toArray(), s: f.along === 'x' ? [w + 0.3, 0.1, 0.22] : [0.22, 0.1, w + 0.3] });
      wins.push({ C, n, tv, w, h, delay: (f.court ? 0 : 0.5) + (k - 1) * 0.12 + Math.abs(a) * 0.02 });
    }));
    instBoxes(lvl[k], winMat, panels, false); instBoxes(lvl[k], bandMat, arches, false); instBoxes(lvl[k], stoneMat, sills, false);
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), shutMat, wins.length * 2); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; lvl[k].add(im);
    shutters.push({ im, wins, key: '' });
  }
  const setShutters = (sh, fn) => {                         // fn(win) -> open angle (0 closed .. ~1.8)
    const angs = sh.wins.map(fn), key = angs.map(a => a.toFixed(2)).join(',');
    if (key === sh.key) return; sh.key = key;
    sh.wins.forEach((w, i) => [-1, 1].forEach((s, j) => {
      const a = angs[i];
      const dir = w.tv.clone().multiplyScalar(-s * Math.cos(a)).addScaledVector(w.n, Math.sin(a));
      const hinge = w.C.clone().addScaledVector(w.tv, s * w.w / 2).addScaledVector(w.n, 0.08);
      _o.position.copy(hinge).addScaledVector(dir, w.w / 4);
      _o.rotation.set(0, Math.atan2(-dir.z, dir.x), 0); _o.scale.set(w.w / 2, w.h, 0.05); _o.updateMatrix(); sh.im.setMatrixAt(i * 2 + j, _o.matrix);
    }));
    sh.im.instanceMatrix.needsUpdate = true;
  };
  // roof: two tiled slabs per wing
  const roof = new THREE.Group(); hero.add(roof);
  {
    const rise = 1.4;
    const slab = (cx, cz, len, along, halfW, side) => {
      const w = Math.hypot(halfW, rise) + 0.5, ang = Math.atan(rise / halfW);
      const geo = along === 'x' ? uvBox(len, 0.2, w, 2, 2) : uvBox(w, 0.2, len, 2, 2);
      const m = meshBox(roof, geo, roofMat, along === 'x' ? [cx, rise / 2, cz + side * halfW / 2] : [cx + side * halfW / 2, rise / 2, cz], true);
      if (along === 'x') m.rotation.x = side * ang; else m.rotation.z = -side * ang;
    };
    for (const s of [-1, 1]) { slab(0, -8, 33, 'x', 4.2, s); slab(0, 8, 33, 'x', 4.2, s); slab(-11, 0, 8.4, 'z', 5.2, s); slab(11, 0, 8.4, 'z', 5.2, s); }
    kit.box(roof, [33, 0.25, 0.3], 0x9a4a30, [0, rise - 0.05, -8]); kit.box(roof, [33, 0.25, 0.3], 0x9a4a30, [0, rise - 0.05, 8]);
  }
  // extra storeys that overshoot the height cap (S6)
  const extra = new THREE.Group(); hero.add(extra);
  WINGS.forEach(([x0, x1, z0, z1], wi) => meshBox(extra, uvBox(x1 - x0, 6, z1 - z0, 3.2, 3.0), facMat2, [(x0 + x1) / 2, 3, (z0 + z1) / 2], true));
  // balcony along the first floor of the street front
  const balc = new THREE.Group(); hero.add(balc);
  {
    meshBox(balc, uvBox(32, 0.22, 1.1, 2, 2), brickMat2, [0, 0, -12.55], true);
    const corb = []; for (let x = -15.4; x <= 15.41; x += 1.4) corb.push({ p: [x, -0.32, -12.4], s: [0.28, 0.42, 0.8] });
    instBoxes(balc, brickMat, corb);
    kit.box(balc, [32, 0.1, 0.12], 0x6b4a2e, [0, 1.0, -13.05]);
    const posts = []; for (let x = -15.9; x <= 15.91; x += 0.6) posts.push({ p: [x, 0.55, -13.05], s: [0.07, 0.9, 0.07] });
    instBoxes(balc, kit.mat(0x6b4a2e), posts, false);
  }
  // courtyard infill (solid block before the courtyard is hollowed out)
  const infill = meshBox(scene, uvBox(12.02, 1, 8.02, 2, 2), brickMat2, [0, 0.5, 0], true);
  // courtyard basin with water
  meshBox(lvl[0], new THREE.BoxGeometry(2.6, 0.7, 1.6), stoneMat, [1.5, 0.35, 2.6], true);
  meshBox(lvl[0], new THREE.BoxGeometry(2.3, 0.05, 1.3), waterMat, [1.5, 0.66, 2.6], false);
  // ruin: jagged brick stubs on top of the first-floor walls (S15)
  const rubble = new THREE.Group(); hero.add(rubble);
  {
    const rr = rng(77), list = [];
    const addEdge = (x0, z0, x1, z1, th) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 1.4); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, h = rr() < 0.3 ? 0.3 : 0.6 + rr() * 3.2; list.push({ p: [lerp(x0, x1, k), h / 2, lerp(z0, z1, k)], s: [x1 !== x0 ? L / n + 0.05 : th, h, z1 !== z0 ? L / n + 0.05 : th] }); } };
    addEdge(-16, -11.6, 16, -11.6, 0.8); addEdge(-16, 11.6, 16, 11.6, 0.8); addEdge(-15.6, -12, -15.6, 12, 0.8); addEdge(15.6, -12, 15.6, 12, 0.8);
    addEdge(-6, -4.4, 6, -4.4, 0.8); addEdge(-6, 4.4, 6, 4.4, 0.8); addEdge(-6.4, -4, -6.4, 4, 0.8); addEdge(6.4, -4, 6.4, 4, 0.8);
    instBoxes(rubble, brickMat, list);
    const gp = []; for (let n = 0; n < 60; n++) gp.push({ p: [-40 + rr() * 80, -LH[0] - LH[1] * 0.6 + 0.06, -20.5 + rr() * 7.5], s: [0.4 + rr() * 1.1, 0.06, 0.3 + rr() * 0.7], c: [0x6f8a42, 0x7f9a4a, 0x5f7a3a][n % 3] });
    instBoxes(rubble, new THREE.MeshStandardMaterial({ roughness: 1 }), gp, false);
    // the roof of a ruin is open: cap the wing tops with grass-topped broken masonry
    WINGS.forEach(([x0, x1, z0, z1]) => kit.box(rubble, [x1 - x0 - 1.6, 0.12, z1 - z0 - 1.6], 0x8a9a5a, [(x0 + x1) / 2, 0.02, (z0 + z1) / 2]));
  }
  rubble.visible = false;
  // 70-foot measuring pole + limit line (S6)
  const pole = new THREE.Group(); scene.add(pole);
  for (let k = 0; k < 7; k++) kit.box(pole, [0.5, 3.45, 0.5], k % 2 ? 0xf2ece0 : 0x3a5f8f, [-19, k * 3.45, -15.5]);
  const capLine = kit.box(pole, [37, 0.18, 0.18], 0xffd34a, [-1.0, TOP + 2.0, -13.2], { emissive: 0x806010 });
  kit.box(pole, [1.4, 0.4, 0.6], 0xffd34a, [-19, TOP + 1.8, -15.5], { emissive: 0x806010 });
  pole.visible = false;
  occB.push([-19.6, -10, -16.1, -18.4, 25, -14.9, T0(SN.law) - 0.01, T0(SN.shops), 'pole']);

  // ---------------- the timber stack (S3-S4) ----------------
  const stack = new THREE.Group(); scene.add(stack); stack.matrixAutoUpdate = false;
  const units = [];
  {
    const rS = rng(13), LS = 3.6;
    for (let L = 0; L < 5; L++) {
      const base = [];
      for (const cx of SHX) { base.push({ x: cx, z: -8, w: 5.1, d: 7.6 }); base.push({ x: cx, z: 8, w: 5.1, d: 7.6 }); }
      for (const z of [-2, 2]) { base.push({ x: -11, z, w: 9.6, d: 3.8 }); base.push({ x: 11, z, w: 9.6, d: 3.8 }); }
      base.forEach((b, i) => {
        const m = meshBox(stack, new THREE.BoxGeometry(1, 1, 1), timberMat, [0, 0, 0], true);
        m.material = timberMat;
        units.push({ m, L, x: b.x + (rS() - 0.5) * 0.6, y: L * LS + LS / 2, z: b.z + (rS() - 0.5) * 0.6, w: b.w * (0.95 + rS() * 0.06), h: LS * (0.92 + rS() * 0.08), d: b.d * (0.95 + rS() * 0.06), ry: (rS() - 0.5) * 0.08, fx: (rS() - 0.5) * 50, fy: 25 + rS() * 25, fz: (rS() - 0.5) * 50, ord: L + rS() * 0.9 });
      });
    }
    units.forEach(u => { u.m.material = new THREE.MeshStandardMaterial({ map: timberT, color: [0xffffff, 0xf2e0c0, 0xe8d0b0, 0xfff4e0][Math.floor(rS() * 4)], roughness: 0.9 }); });
  }
  const tumbler = units.find(u => u.L === 4 && u.x < -12 && u.z < 0);
  const smokeMat = new THREE.MeshStandardMaterial({ color: 0x8a8580, transparent: true, opacity: 0.55, roughness: 1 });
  const smoke = [];
  { const rS = rng(19); for (let n = 0; n < 22; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), smokeMat); m.visible = false; scene.add(m); smoke.push({ m, x: -10 + rS() * 22, z: -9 + rS() * 18, ph: rS(), s: 1.2 + rS() * 1.6 }); } }
  const flameMat = new THREE.MeshStandardMaterial({ color: 0xff8a2a, emissive: 0xff4a00, emissiveIntensity: 0.9, transparent: true, opacity: 0.9 });
  const flames = [];
  { const rS = rng(29); for (let n = 0; n < 9; n++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1, 7).translate(0, 0.5, 0), flameMat); m.visible = false; scene.add(m); flames.push({ m, x: 5 + rS() * 8, z: -10 + rS() * 4, h: 1.5 + rS() * 1.5, ph: rS() * 9 }); } }

  // ---------------- brick-faced concrete demo wall (S5) ----------------
  const demo = new THREE.Group(); scene.add(demo); demo.visible = false;
  const DWX0 = -9.5, DWX1 = -3.5, DWZ = -17.6, DWH = 2.6;
  const skinA = meshBox(demo, uvBox(6, 1, 0.35, 0.9, 0.9), brickMat2, [(DWX0 + DWX1) / 2, 0.5, DWZ - 0.475], true);
  const skinB = meshBox(demo, uvBox(6, 1, 0.35, 0.9, 0.9), brickMat2, [(DWX0 + DWX1) / 2, 0.5, DWZ + 0.475], true);
  const core = meshBox(demo, uvBox(5.98, 1, 0.6, 1.2, 1.2), concMat, [(DWX0 + DWX1) / 2, 0.5, DWZ], true);
  const pourWorker = kit.person(demo, [0, 0, DWZ - 1.2]); pourWorker.children[0].material = kit.mat(0xc96a4a);
  const basket = kit.box(pourWorker, [0.6, 0.35, 0.5], 0x9a7a4a, [0, 1.25, 0.4]);
  const brickWorker = kit.person(demo, [DWX0 + 0.8, 0, DWZ - 1.3]); brickWorker.children[0].material = kit.mat(0x6f8fb0);
  const looseBricks = instBoxes(demo, brickMat2, Array.from({ length: 18 }, (_, i) => ({ p: [DWX1 + 0.7 + (i % 3) * 0.32, 0.06 + Math.floor(i / 9) * 0.12, DWZ + 0.6 + Math.floor(i / 3) % 3 * 0.18], s: [0.3, 0.1, 0.15] })));
  occB.push([DWX0 - 0.3, -10, DWZ - 0.8, DWX1 + 0.3, 3.2, DWZ + 0.8, T0(SN.brick) - 0.01, T0(SN.law), 'demo']);

  // ======================= CUTAWAY DIORAMA (S10-S12) =======================
  const dio = new THREE.Group(); scene.add(dio);
  const DZ0 = -45, DZ1 = -38.3, RX0 = 75.4, RX1 = 85, SX0 = 85.2, SX1 = 88.6, SXC = 86.9;
  {
    meshBox(dio, uvBox(0.4, TOP, 7, 2, 2), brickMat2, [75.2, TOP / 2, -41.5], true);
    meshBox(dio, uvBox(0.4, TOP, 7, 2, 2), brickMat2, [88.8, TOP / 2, -41.5], true);
    meshBox(dio, uvBox(14, 0.4, 7, 2, 2), concMat, [82, TOP + 0.2, -41.5], true);
    meshBox(dio, uvBox(14.4, 0.6, 7.4, 2, 2), roofMat, [82, TOP + 0.6, -41.5], true);
    const wallCols = [[226, 214, 190], [168, 62, 46], [218, 170, 96], [236, 228, 208], [176, 166, 150]];
    for (let k = 0; k < 5; k++) {
      const y = LB[k];
      const pm = new THREE.MeshStandardMaterial({ map: k === 1 ? canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#a83e2e'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8c46a'; for (const x of [10, 136]) { g.fillRect(x, 20, 110, 4); g.fillRect(x, 104, 110, 4); g.fillRect(x, 20, 4, 88); g.fillRect(x + 106, 20, 4, 88); } g.fillStyle = '#2f2a26'; g.fillRect(0, 112, w, 16); g.fillStyle = '#5f8a5a'; g.beginPath(); g.arc(65, 64, 14, 0, 7); g.arc(191, 64, 14, 0, 7); g.fill(); }) : plasterTex(40 + k, wallCols[k]), roughness: 0.95 });
      if (k === 1) pm.map.repeat.set(2, 1);
      meshBox(dio, new THREE.BoxGeometry(RX1 - RX0, LH[k], 0.3), pm, [(RX0 + RX1) / 2, y + LH[k] / 2, DZ1 + 0.15], true);
      meshBox(dio, new THREE.BoxGeometry(SX1 - RX1, LH[k], 0.3), plMat, [(RX1 + SX1) / 2, y + LH[k] / 2, DZ1 + 0.15], true);
      meshBox(dio, new THREE.BoxGeometry(0.2, LH[k], DZ1 - DZ0), plMat, [(RX1 + SX0) / 2, y + LH[k] / 2, (DZ0 + DZ1) / 2], true);
      if (k >= 1) {
        meshBox(dio, uvBox(RX1 - RX0 + 0.2, 0.32, DZ1 - DZ0, 1.5, 1.5), k === 1 ? new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (g, w, h) => { for (let y2 = 0; y2 < h; y2 += 16) for (let x = 0; x < w; x += 16) { g.fillStyle = (x + y2) / 16 % 2 ? '#e8e0d0' : '#cfc2a8'; g.fillRect(x, y2, 16, 16); } g.fillStyle = '#7a4a3a'; g.fillRect(0, 0, w, 6); }), roughness: 0.9 }) : woodMat, [(RX0 + RX1 + 0.2) / 2, y - 0.16, (DZ0 + DZ1) / 2], true);
        const land = k % 2 === 0 ? [-39.5, DZ1] : [DZ0, -43.8];
        meshBox(dio, new THREE.BoxGeometry(SX1 - SX0, 0.32, land[1] - land[0]), woodMat, [SXC, y - 0.16, (land[0] + land[1]) / 2], true);
      }
    }
    // stairs: one steep flight per storey, alternating direction
    const steps = [];
    for (let k = 0; k < 4; k++) {
      const n = 14, zA = k % 2 === 0 ? -39.5 : -43.8, zB = k % 2 === 0 ? -43.8 : -39.5;
      for (let i = 0; i < n; i++) { const y = LB[k] + (i + 1) * LH[k] / n; steps.push({ p: [SXC, y - 0.1, lerp(zA, zB, (i + 0.5) / n)], s: [SX1 - SX0 - 0.1, 0.2, Math.abs(zB - zA) / n + 0.05] }); }
    }
    instBoxes(dio, stoneMat, steps);
    // rooms: partitions and furniture
    const parts = [[], [], [80.2], [78.6, 81.8], [77.8, 80.2, 82.6]];
    parts.forEach((xs, k) => xs.forEach(x => meshBox(dio, new THREE.BoxGeometry(0.15, LH[k], DZ1 - DZ0), plMat, [x, LB[k] + LH[k] / 2, (DZ0 + DZ1) / 2], true)));
    // L0 shop
    kit.box(dio, [3.4, 1.0, 0.6], 0xd8cdb8, [78.5, 0, -43.6]); for (let i = 0; i < 4; i++) { const j = new THREE.Mesh(jarGeo, kit.mat(0xc07a4e)); j.position.set(77.3 + i * 0.8, 1.0, -43.6); dio.add(j); }
    kit.person(dio, [80.5, 0, -42.5]).children[0].material = kit.mat(0xd9b04a);
    // L1 piano nobile: couches, table, lamp stand, rug, family
    const y1 = LB[1];
    kit.box(dio, [5, 0.04, 3], 0x5a7a9a, [80, y1, -41.8]);
    for (const [x, ry] of [[77.6, 0], [82.4, 0]]) { kit.box(dio, [2.4, 0.55, 1.0], 0x8a3a2e, [x, y1, -39.6]); kit.box(dio, [2.4, 0.5, 0.2], 0x6b4a2e, [x, y1 + 0.5, -39.1]); kit.box(dio, [0.6, 0.15, 0.8], 0xf2ece0, [x - 0.8, y1 + 0.55, -39.6]); }
    { const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.08, 18), kit.mat(0x7a5a3a)); tb.position.set(80, y1 + 0.75, -41.2); dio.add(tb); kit.box(dio, [0.12, 0.75, 0.12], 0x6b4a2e, [80, y1, -41.2]); }
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), kit.mat([0x7a2a5a, 0xd9b04a, 0x5f8a5a][i])); b.position.set(79.7 + i * 0.3, y1 + 0.87, -41.2); dio.add(b); }
    kit.box(dio, [0.08, 1.6, 0.08], 0xb89a5a, [84.2, y1, -40.2]); { const f = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), kit.mat(0xfff0c0, { emissive: 0xffb040 })); f.position.set(84.2, y1 + 1.7, -40.2); dio.add(f); }
    const fam = [kit.person(dio, [78.8, y1, -42.4]), kit.person(dio, [81.4, y1, -42.0]), kit.person(dio, [80.2, y1, -43.2], 0.7)];
    fam[0].children[0].material = kit.mat(0xe8d8b8); fam[1].children[0].material = kit.mat(0x7a2a5a); fam[2].children[0].material = kit.mat(0x6f8fb0);
    // L2: two rooms with beds + tables
    for (const x of [77.8, 82.6]) { kit.box(dio, [2.0, 0.5, 1.0], 0xe8e0d0, [x, LB[2], -39.4]); kit.box(dio, [0.9, 0.7, 0.6], 0x7a5a3a, [x + 0.3, LB[2], -42.4]); }
    kit.person(dio, [79.0, LB[2], -42.8]).children[0].material = kit.mat(0xb89a5a);
    // L3: three small rooms
    for (const x of [77.0, 80.2, 83.4]) kit.box(dio, [1.6, 0.4, 0.8], 0xd8ccb4, [x, LB[3], -39.3]);
    kit.person(dio, [80.6, LB[3], -42.6]).children[0].material = kit.mat(0x8a5a7a);
    // L4: four tiny rooms with straw beds
    for (const x of [76.6, 79.0, 81.4, 83.8]) kit.box(dio, [1.4, 0.22, 0.7], 0xd9c27a, [x, LB[4], -39.2]);
    kit.person(dio, [82.0, LB[4], -42.4], 0.95).children[0].material = kit.mat(0x9a8a7a);
    // front edge of each slab: concrete section
    for (let k = 1; k < 5; k++) kit.box(dio, [SX1 - RX0, 0.34, 0.12], 0x9d978c, [(RX0 + SX1) / 2, LB[k] - 0.33, DZ0 - 0.05]);
  }
  // coin stacks: fewer coins = cheaper flat (S12)
  const coinGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.16, 18);
  const coinMat = kit.mat(0xf2c14e, { emissive: 0x6a4a00, metalness: 0.4, roughness: 0.4 });
  const COINS = [0, 8, 5, 3, 1];
  const coins = [];
  for (let k = 1; k < 5; k++) for (let i = 0; i < COINS[k]; i++) { const m = new THREE.Mesh(coinGeo, coinMat); m.castShadow = true; m.position.set(83.9, LB[k] + 0.08 + i * 0.17, -44.1); m.visible = false; dio.add(m); coins.push({ m, k, i }); }
  // water carrier with a jar on his shoulder
  const carrier = kit.person(dio, [SXC, 0, -44.5]); carrier.children[0].material = kit.mat(0xc96a4a);
  { const j = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.75, 10), kit.mat(0xc9875a)); j.position.set(0.28, 1.55, 0); j.rotation.z = -0.5; carrier.add(j); }
  const carrierPos = (t) => {
    const p = clamp((t - T0(SN.water) - 0.1) / 6.4) * 4.6;   // 0..0.6 walk to the stair foot, then 4 flights
    if (p < 0.6) return { x: SXC, y: 0, z: lerp(-44.5, -39.5, p / 0.6), ry: -Math.PI / 2, bob: p };
    const q = Math.min(3.999, (p - 0.6) * 1.0), k = Math.floor(q), f = q - k;
    const zA = k % 2 === 0 ? -39.5 : -43.8, zB = k % 2 === 0 ? -43.8 : -39.5;
    return { x: SXC, y: LB[k] + f * LH[k] + 0.05, z: lerp(zA, zB, f), ry: k % 2 === 0 ? Math.PI / 2 : -Math.PI / 2, bob: q };
  };

  // ---------------- city walkers + carts on the front street ----------------
  const NW = 70, rW = rng(44);
  const walkers = crowd(scene, NW, tunic, 44);
  const wData = [];
  for (let i = 0; i < NW; i++) { const lane = i % 3; wData.push({ z: lane === 0 ? -13.6 + rW() * 0.5 : lane === 1 ? -15.4 + rW() * 0.5 : -45 + rW() * 25, x0: rW() * 120, v: (rW() < 0.5 ? -1 : 1) * (1.0 + rW() * 0.5), ph: rW() * 6, piazza: lane === 2, px: -18 + rW() * 36 }); }
  const carts = [mkCart(scene, 0x9a6a3e), mkCart(scene, 0x7a5a3a)];

  // ======================= GUS =======================
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  // gag rig: sill, pulley beam, wheel, ropes, buckets, neighbours at the windows (courtyard face of the back wing)
  const RPX = 1.5, RPZ = 3.0, PUL_Y = 18.3;
  const gagG = new THREE.Group(); scene.add(gagG); gagG.visible = false;
  const GSILL = V3(1.05, LB[4] + WS[4] - 0.05, 3.55);
  kit.box(gagG, [1.9, 0.12, 0.9], 0xd8cdb8, [GSILL.x, GSILL.y - 0.12, GSILL.z]);
  kit.box(gagG, [0.3, 0.3, 1.4], 0x6b4a2e, [RPX, PUL_Y + 0.35, 3.35]);
  { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 14), kit.mat(0x5a3e28)); wh.rotation.z = Math.PI / 2; wh.position.set(RPX, PUL_Y, RPZ + 0.12); gagG.add(wh); }
  const ropeMat = kit.mat(0xc9a86a);
  const ropeMain = new THREE.Mesh(rodGeo, ropeMat); ropeMain.userData.r = 0.05; gagG.add(ropeMain);
  const ropeFree = new THREE.Mesh(rodGeo, ropeMat); ropeFree.userData.r = 0.05; gagG.add(ropeFree);
  const mkBucket = () => {
    const b = new THREE.Group(); gagG.add(b);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.45, 12), kit.mat(0x8a5a32)); body.position.y = -0.55; body.castShadow = true; b.add(body);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.06, 12), kit.mat(0x3a3a3a)); band.position.y = -0.45; b.add(band);
    const wt = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.02, 12), waterMat); wt.position.y = -0.34; b.add(wt);
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 16, Math.PI), kit.mat(0x3a3a3a)); h.position.y = -0.33; b.add(h);
    return b;
  };
  const buckets = [mkBucket(), mkBucket(), mkBucket(), mkBucket()];
  const busts = [1, 2, 3].map(k => {
    const g = new THREE.Group(); gagG.add(g);
    g.position.set(RPX, LB[k] + WS[k] + 0.05, 4.0);
    kit.box(g, [0.55, 0.6, 0.35], tunic[k + 1], [0, 0, 0]);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), kit.mat(0x8a6448)); hd.position.y = 0.82; g.add(hd);
    const arm = new THREE.Group(); arm.position.set(0.2, 0.5, 0); g.add(arm);
    kit.box(arm, [0.12, 0.12, 0.8], tunic[k + 1], [0, -0.06, -0.4]);
    g.userData.arm = arm; return g;
  });
  // hook times + heights of each bucket on the rope
  const HOOK_Y = [0.95, LB[1] + 2.6, LB[2] + 1.7, LB[3] + 1.5];
  const ropeS = t => {                                       // metres of rope Gus has hauled in
    const a = T0(SN.gag1) + 0.9, b = T0(SN.gag2);
    if (t < a) return 0;
    if (t < b) return 4.8 * ease.inOut(clamp((t - a) / (b - a)));
    return 4.8 + 3.6 * ease.out(clamp((t - b) / (T1(SN.gag2) - b - 0.5)));
  };
  const HOOK_T = [-1, T0(SN.gag2) + 0.15, T0(SN.gag2) + 0.55, T0(SN.gag2) + 0.95];

  // final perch: on the kerb in front of the shops
  const GF = V3(-4.2, 0.25, -13.55);

  // ======================= HUD overlays =======================
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  const wn = {
    million: wAt(/^million/i, 0, 1.6),
    house1: wAt(/^house/i, 1, T0(1) + 1.6),
    runs: wAt(/^runs/i, 2, T0(2) + 1.4),
    islands: wAt(/^island/i, 3, T1(3) - 0.6), stack: wAt(/^stack/i, 3, T0(3) + 0.8),
    fire: wAt(/^fire/i, 4, T0(4) + 2.2), fall: wAt(/^fall/i, 4, T1(4) - 0.5),
    concrete: wAt(/^concrete/i, 5, T0(5) + 1.4), brick: wAt(/^brick/i, 5, T1(5) - 0.4),
    caps: wAt(/^caps/i, 6, T0(6) + 0.8), n70: wAt(/^(70|seventy)/i, 6, T0(6) + 1.9), n20: wAt(/^(20|twenty)/i, 6, T1(6) - 0.9),
    shops: wAt(/^shops/i, 7, T0(7) + 2.4), taber: wAt(/^taber/i, 7, T1(7) - 0.6),
    mezz: wAt(/^mezz/i, 8, T0(8) + 2.2), sleeps: wAt(/^sleep/i, 8, T1(8) - 0.5),
    dark: wAt(/^dark/i, 9, T0(9) + 1.2), hollow: wAt(/^hollow/i, 9, T0(9) + 2.4), windows: wAt(/^window/i, 9, T1(9) - 0.5),
    best: wAt(/^best/i, 10, T0(10) + 1.2), first10: wAt(/^first/i, 10, T0(10) + 2.6),
    lifts: wAt(/^lift/i, 11, T0(11) + 0.3), water: wAt(/^water/i, 11, T0(11) + 1.4), stairs: wAt(/^stairs/i, 11, T1(11) - 0.4),
    higher: wAt(/^higher/i, 12, T0(12) + 0.6), cheaper: wAt(/^cheaper/i, 12, T1(12) - 0.9),
    rope: wAt(/^rope/i, 13, T1(13) - 1.4),
    bucket: wAt(/^bucket/i, 14, T0(14) + 1.0), lift14: wAt(/^lift/i, 14, T1(14) - 0.4),
    ostia: wAt(/^(ost|ast)/i, 15, T0(15) + 1.4), thousand: wAt(/^(2|two)/i, 15, T1(15) - 1.4),
    diana: wAt(/^diana/i, 16, T0(16) + 1.6), shops16: wAt(/^shops/i, 16, T0(16) + 2.2), flats: wAt(/^flats/i, 16, T0(16) + 3.0), balcony: wAt(/^balcon/i, 16, T1(16) - 0.6),
  };
  Hh(lbl('UP TO 1,000,000 PEOPLE', YEL), wn.million - 0.1, T0(1), 0, YA, 0.1);
  Hh(lbl('ONE HOUSE EACH', WRM), wn.house1 - 0.2, T0(2), 0, YA, 0.11);
  Hh(lbl('NO ROOM!', ORG), wn.runs - 0.1, T0(3), 0, YA, 0.14);
  Hh(lbl('STACK THEM UP', YEL), wn.stack - 0.1, T0(4), 0, YA, 0.11);
  Hh(lbl('INSULA = ISLAND', WRM), wn.islands - 0.2, T0(4), 0, YB, 0.11);
  Hh(lbl('FIRE!', ORG), wn.fire - 0.1, T0(5), 0, YA, 0.14);
  Hh(lbl('COLLAPSE!', ORG), wn.fall - 0.15, T0(5), 0, YB, 0.12);
  Hh(lbl('BRICK-FACED CONCRETE', YEL), wn.concrete - 0.2, T0(6), 0, YA, 0.09);
  Hh(lbl('BRICK SKIN, CONCRETE CORE', WRM), wn.brick - 0.3, T0(6), 0, YB, 0.08);
  Hh(lbl('HEIGHT CAP', BLU), wn.caps - 0.1, wn.n70 - 0.15, 0, YA, 0.12);
  Hh(lbl('70 ROMAN FEET', YEL), wn.n70 - 0.1, T0(7), 0, YA, 0.12);
  Hh(lbl('≈ 20 M', WRM), wn.n20 - 0.1, T0(7), 0, YB, 0.12);
  Hh(lbl('SHOPS = TABERNAE', YEL), wn.shops - 0.1, T0(8), 0, YA, 0.1);
  Hh(lbl('MEZZANINE', YEL), wn.mezz - 0.15, T0(9), 0, YA, 0.12);
  Hh(lbl('FAMILY SLEEPS UP HERE', WRM), wn.sleeps - 0.35, T0(9), 0, YB, 0.09);
  Hh(lbl('DARK INSIDE?', BLU), wn.dark - 0.2, wn.hollow - 0.1, 0, YA, 0.12);
  Hh(lbl('COURTYARD', YEL), wn.hollow - 0.05, T0(10), 0, YA, 0.12);
  Hh(lbl('+ WINDOWS', WRM), wn.windows - 0.2, T0(10), 0, YB, 0.11);
  Hh(lbl('BEST FLAT', YEL), wn.best - 0.1, T0(11), 0, YA, 0.13);
  Hh(lbl('1ST FLOOR', WRM), wn.first10 - 0.1, T0(11), 0, YB, 0.12);
  Hh(lbl('NO LIFTS', BLU), wn.lifts - 0.1, T0(12), 0, YA, 0.12);
  Hh(lbl('NO RUNNING WATER', BLU), wn.water - 0.2, T0(12), 0, YB, 0.1);
  Hh(lbl('SMALLER + CHEAPER', YEL), wn.higher - 0.1, T0(13), 0, YA, 0.1);
  Hh(lbl('CHEAPEST AT THE TOP', WRM), wn.cheaper - 0.2, T0(13), 0, YB, 0.09);
  Hh(kit.bubble(scene, "I'm the lift now.", [0, 0, 0], 1), wn.lift14 - 0.45, T0(15), -0.2, 0.82, 0.12);
  Hh(lbl('OSTIA TODAY', YEL), wn.ostia - 0.1, T0(16), 0, YA, 0.12);
  Hh(lbl('NEARLY 2,000 YEARS', WRM), wn.thousand - 0.1, T0(16), 0, YB, 0.1);
  Hh(lbl('HOUSE OF DIANA', YEL), wn.diana - 0.2, wn.shops16 - 0.1, 0, YA, 0.11);
  Hh(lbl('SHOPS BELOW', WRM), wn.shops16 - 0.1, wn.flats - 0.1, 0, YA, 0.11);
  Hh(lbl('FLATS ABOVE', WRM), wn.flats - 0.1, T0(17), 0, YA, 0.11);
  Hh(lbl('BALCONY', YEL), wn.balcony - 0.15, T0(17), 0, YB, 0.12);
  Hh(lbl('ROMAN INSULA'), T0(17) + 0.3, END + 1, 0, 1.3, 0.12);
  Hh(lbl('House of Diana, Ostia', WRM), T0(17) + 0.8, T0(18), 0, 0.84, 0.08);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(18) + 0.6, END + 1, 0.55, -0.42, 0.1);

  // ======================= TIMELINE =======================
  const focusSun = (x, z, k = 0) => { sun.target.position.set(x, 0, z); sun.position.set(x + 90 + 60 * k, 170 - 80 * k, z - 130); sun.target.updateMatrixWorld(); };
  const _shear = new THREE.Matrix4();
  const ringOn = t => t < T0(SN.stack);
  // hero storey scales (k = 0..4)
  const lvlScale = (k, t) => {
    if (t < T0(SN.brick)) return 0;
    if (k === 0) return prog(t, T0(SN.brick) + 0.3, D(SN.brick) - 0.5, ease.inOut);
    const rise = prog(t, T0(SN.law) + 0.1 + (k - 1) * 0.28, 0.4, ease.back);
    if (k === 1) return t < T0(SN.ostia) ? rise : t < T0(SN.finale) ? 1 - 0.4 * prog(t, wn.ostia + 0.6, 0.5, ease.in) : 0.6 + 0.4 * prog(t, T0(SN.finale) + 0.1, 0.4, ease.back);
    if (t < T0(SN.ostia)) return rise;
    if (t < T0(SN.finale)) return 1 - prog(t, wn.ostia - 0.2 + (4 - k) * 0.35, 0.55, ease.in);
    return prog(t, T0(SN.finale) + 0.25 + (k - 2) * 0.45, 0.5, ease.back);
  };
  const extraH = t => 6.0 * prog(t, T0(SN.law) + 1.15, 0.45, ease.out) * (1 - prog(t, wn.n70 - 0.05, 0.5, ease.back));
  const ruinOn = t => t >= wn.ostia - 0.2 && t < T0(SN.finale) + 0.3;
  const stackTop = t => { let y = 0; for (let k = 0; k < 5; k++) y += LH[k] * Math.max(0, lvlScale(k, t)); return y; };
  const infillDrop = t => prog(t, wn.hollow - 0.15, 0.9, ease.in);

  on(t => {
    const gold = prog(t, T0(SN.reveal) - 0.3, 1.4);
    setGolden(gold);
    if (ringOn(t)) { scene.fog.near = 220; scene.fog.far = 640; focusSun(N.x, N.z); }
    else if (t >= T0(SN.twist) && t < T0(SN.gag1)) { scene.fog.near = 300; scene.fog.far = 900; focusSun(DX, -40); }
    else { scene.fog.near = 300; scene.fog.far = 900; focusSun(0, -8, gold); }
    ring.visible = ringOn(t);
    nb.visible = nbRoof.visible = dio.visible = !ringOn(t);

    // ---- naive city ----
    if (ringOn(t)) {
      const kIn = t < T0(SN.naive) ? 0.0 : clamp((t - T0(SN.naive) - 0.1) / (D(SN.naive) - 0.3)) * 1.12 + 0.0;
      const kOver = t < T0(SN.noroom) ? 0 : clamp((t - T0(SN.noroom) - 0.25) / 1.6);
      setHouses(t >= T0(SN.noroom) ? 1.2 : kIn, kOver);
      hcData.forEach((o, i) => {
        const z = Math.min(o.z0 + o.v * (t + 2), o.qz), walking = z < o.qz - 0.01;
        hookCrowd.set(i, o.qx + (walking ? 0 : 0.05 * Math.sin(t * 3 + o.ph)), walking ? Math.abs(Math.sin(t * 6 + o.ph)) * 0.06 : 0, z, walking ? Math.PI / 2 : Math.PI / 2 + 0.3 * Math.sin(o.ph + t), 1);
      });
      hookCrowd.commit();
      hookCarts.forEach((c, i) => { c.position.set(N.x + (i ? -2.2 : 2.2), 0, N.z - RR - 70 - i * 34 + t * 2.2); c.rotation.y = -Math.PI / 2; });
    }

    // ---- timber stack ----
    const stOn = t >= T0(SN.stack) && t < T0(SN.brick);
    stack.visible = stOn;
    if (stOn) {
      const wob = prog(t, T0(SN.fire) + 0.3, 1.0, ease.inOut);
      const kx = 0.035 * wob * Math.sin(t * 5.2) + 0.03 * prog(t, wn.fall - 0.4, 0.8), kz = 0.02 * wob * Math.sin(t * 4.1 + 1);
      _shear.set(1, kx, 0, 0, 0, 1, 0, 0, 0, kz, 1, 0, 0, 0, 0, 1); stack.matrix.copy(_shear); stack.matrixWorldNeedsUpdate = true;
      units.forEach(u => {
        const k = prog(t, T0(SN.stack) + 0.1 + u.ord * 0.55, 0.6, ease.back);
        u.m.visible = k > 0.002;
        let x = u.x + u.fx * (1 - k), y = u.y + u.fy * (1 - k), z = u.z + u.fz * (1 - k), rz = 0, rx = 0;
        if (u === tumbler) { const f = prog(t, wn.fall - 0.25, 1.1, ease.in); x -= 9 * f; y -= (u.y - u.h / 2) * f * f; z -= 4 * f; rz = 1.4 * f; rx = 0.4 * f; }
        const jit = wob * 0.08 * Math.sin(t * 13 + u.ord * 7) * (u.L / 4);
        u.m.position.set(x + jit, y, z); u.m.rotation.set(rx, u.ry + jit * 0.5, rz + (1 - k) * 0.6); u.m.scale.set(u.w, u.h, u.d);
      });
    }
    const fireK = t >= T0(SN.fire) && t < T0(SN.brick) ? prog(t, wn.fire - 0.4, 0.6) : 0;
    smoke.forEach(o => { o.m.visible = fireK > 0.01; if (o.m.visible) { const p = ((t * 0.35 + o.ph) % 1); o.m.position.set(o.x + p * 3, 18 + p * 14, o.z); o.m.scale.setScalar(o.s * (0.6 + p * 1.6) * fireK); } });
    flames.forEach(o => { o.m.visible = fireK > 0.01; if (o.m.visible) { o.m.position.set(o.x, 18, o.z); o.m.scale.set(1, o.h * fireK * (0.7 + 0.3 * Math.sin(t * 11 + o.ph)), 1); } });

    // ---- hero insula ----
    const heroOn = t >= T0(SN.brick);
    hero.visible = heroOn; infill.visible = heroOn && infillDrop(t) < 0.999;
    if (heroOn) {
      let y = 0;
      for (let k = 0; k < 5; k++) { const s = Math.max(0.0005, lvlScale(k, t)); lvl[k].position.y = y; lvl[k].scale.y = s; lvl[k].visible = s > 0.002; y += LH[k] * s; }
      const ex = extraH(t);
      extra.position.y = y; extra.scale.y = Math.max(0.001, ex / 6); extra.visible = ex > 0.01;
      roof.position.y = y + ex; roof.visible = lvlScale(4, t) > 0.3 && !(t >= wn.ostia && t < T0(SN.finale) + 1.2);
      const top = y;
      infill.scale.y = Math.max(0.01, top); infill.position.y = top / 2 - (top + 1) * infillDrop(t);
      // shutters: closed until the courtyard opens, then swing open in a wave; gone in the ruin
      const openT = wn.hollow + 0.5;
      shutters.forEach((sh, i) => { setShutters(sh, w => t < openT ? 0 : 1.75 * prog(t, openT + w.delay, 0.45, ease.out)); });
      shutters[0].im.visible = !(t >= wn.ostia - 0.2 && t < T0(SN.finale) + 0.3);
      // shop shutters lift in sequence along the street
      shopShut.forEach((m, i) => { const k = prog(t, T0(SN.shops) + 0.3 + i * 0.32, 0.4, ease.inOut); m.position.y = DOORH / 2 + k * (DOORH - 0.25); m.scale.y = Math.max(0.05, 1 - 0.92 * k); m.visible = !ruinOn(t); });
      shopStuff.visible = mezz.visible = keeper.visible = !ruinOn(t);
      shopLight.intensity = t >= T0(SN.shops) && t < T0(SN.court) ? 5 : 0;
      // shopkeeper climbs to the mezzanine
      if (t >= T0(SN.mezz)) {
        const c = prog(t, T0(SN.mezz) + 0.7, 2.0, ease.inOut);
        if (c <= 0) keeper.position.set(HS + 0.6, 0, -9.9);
        else if (c < 0.2) keeper.position.set(lerp(HS + 0.6, HS + 1.4, c / 0.2), 0, lerp(-9.9, -9.85, c / 0.2));
        else { const q = (c - 0.2) / 0.8; keeper.position.set(HS + 1.4, q * (MZY + 0.15), lerp(-9.85, -8.6, Math.max(0, q - 0.75) * 4) + 0.15 * Math.sin(q * Math.PI)); }
        keeper.rotation.y = 0;
      } else { keeper.position.set(HS + 0.6, 0, -9.9); keeper.rotation.y = Math.PI / 2; }
      // balcony: sits on the first floor; hidden in the ruin; slides out in the finale
      balc.position.y = lvl[1].position.y; balc.visible = lvlScale(1, t) > 0.95 && !(t >= wn.ostia - 0.2 && t < wn.balcony - 0.3);
      balc.position.z = 0;
      if (t >= T0(SN.finale)) balc.position.z = 1.2 * (1 - prog(t, wn.balcony - 0.3, 0.6, ease.back));
      rubble.visible = t >= wn.ostia + 0.4 && t < T0(SN.finale) + 0.5;
      rubble.position.y = lvl[1].position.y + LH[1] * lvlScale(1, t);
      pole.visible = t >= T0(SN.law) && t < T0(SN.shops);
      capLine.material.emissiveIntensity = 0.6 + 0.4 * Math.sin(t * 10);
    }
    // neighbours ruin too
    const nr = t >= T0(SN.ostia) ? (t < T0(SN.finale) ? prog(t, wn.ostia, 0.9, ease.in) : 1 - prog(t, T0(SN.finale) + 0.3, 1.5, ease.back)) : 0;
    nb.scale.y = 1 - 0.65 * nr; nbRoof.visible = !ringOn(t) && nr < 0.05;

    // ---- demo wall ----
    demo.visible = t >= T0(SN.brick) && t < T0(SN.law);
    if (demo.visible) {
      const kb = prog(t, T0(SN.brick) + 0.15, D(SN.brick) - 0.4, ease.linear), hb = Math.max(0.12, Math.floor(kb * 11) / 11 * DWH + 0.12);
      const hc = Math.max(0.05, Math.min(hb - 0.12, prog(t, T0(SN.brick) + 0.6, D(SN.brick) - 0.6, ease.linear) * DWH));
      [skinA, skinB].forEach(m => { m.scale.y = hb; m.position.y = hb / 2; });
      core.scale.y = hc; core.position.y = hc / 2;
      pourWorker.position.set(lerp(DWX0 + 0.5, DWX1 - 0.5, 0.5 + 0.5 * Math.sin(t * 1.6)), 0, DWZ + 1.25); pourWorker.rotation.y = Math.PI / 2;
      basket.rotation.x = 0.4 + 0.3 * Math.sin(t * 5);
      brickWorker.rotation.y = Math.PI + 0.4 * Math.sin(t * 4);
    }

    // ---- diorama ----
    if (dio.visible) {
      const cp = carrierPos(t);
      carrier.position.set(cp.x, cp.y + Math.abs(Math.sin(cp.bob * 18)) * 0.05, cp.z); carrier.rotation.y = cp.ry;
      coins.forEach(c => { const k = prog(t, wn.higher - 0.2 + (c.k - 1) * 0.4 + c.i * 0.06, 0.3, ease.back); c.m.visible = t >= T0(SN.twist) && k > 0.01; c.m.scale.setScalar(Math.max(0.01, k)); if (t < wn.higher - 0.2) c.m.visible = false; });
    }

    // ---- walkers + carts ----
    const showW = t >= T0(SN.stack);
    walkers.visible(showW);
    if (showW) {
      wData.forEach((o, i) => {
        let x, z = o.z, ry;
        if (o.piazza) { x = o.px + 3 * Math.sin(t * 0.2 + o.ph); z = o.z + 2 * Math.cos(t * 0.17 + o.ph); ry = t * 0.2 + o.ph; }
        else { x = -60 + (((o.x0 + o.v * t) % 120) + 120) % 120; ry = o.v > 0 ? 0 : Math.PI; }
        let hide = false;
        if (t >= T0(SN.mezz) && t < T0(SN.court) && Math.abs(x - HS) < 3 && z > -18) hide = true;
        if (t >= T0(SN.follow) - 0.05 && Math.abs(x - GF.x) < 7 && z > -20) hide = true;
        if (t >= T0(SN.shops) && t < T0(SN.mezz) && z < -14.5 && Math.abs(x - lerp(-15, 3, ease.cruise(clamp((t - T0(SN.shops)) / D(SN.shops))))) < 2.5) hide = true;
        walkers.set(i, x, (o.piazza ? 0 : 0.0) + (z > -14.5 ? 0.25 : 0) + Math.abs(Math.sin(t * 6 + o.ph)) * 0.05, z, ry, hide ? 0 : 1);
      });
      walkers.commit();
    }
    carts.forEach((c, i) => {
      c.visible = showW && !(t >= T0(SN.brick) && t < T0(SN.law)) && !(t >= T0(SN.shops) && t < T0(SN.court)) && t < T0(SN.follow) - 0.05;
      const x = -60 + (((i * 60 + (i ? -1 : 1) * 2.4 * t) % 120) + 120) % 120;
      c.position.set(x, 0, -18.6); c.rotation.y = i ? Math.PI : 0;
    });

    // ---- Gus ----
    let gOn = false;
    gagG.visible = t >= T0(SN.gag1) && t < T0(SN.ostia);
    if (gagG.visible) {
      gOn = true; gus.scale.setScalar(0.8);
      const S0 = ropeS(t), strain = t >= T0(SN.gag2) ? 1 : 0;
      // buckets
      const ys = [];
      buckets.forEach((b, i) => {
        const hooked = i === 0 || t >= HOOK_T[i];
        const y = i === 0 ? HOOK_Y[0] + S0 : HOOK_Y[i] + (S0 - ropeS(HOOK_T[i]));
        b.visible = hooked || t >= HOOK_T[i] - 0.5;
        b.position.set(hooked ? RPX : RPX + 0.1, hooked ? y : HOOK_Y[i] - 0.1, hooked ? RPZ : 3.6);
        b.rotation.z = 0.08 * Math.sin(t * 4 + i);
        ys.push(y);
      });
      const lowY = ys[0];
      setRod(ropeMain, V3(RPX, lowY - 0.3, RPZ), V3(RPX, PUL_Y, RPZ));
      busts.forEach((g, i) => { const k = prog(t, HOOK_T[i + 1] - 0.6, 0.35, ease.back) * (1 - prog(t, HOOK_T[i + 1] + 0.5, 0.4)); g.visible = t >= T0(SN.gag2) - 0.2; g.position.z = 4.05 - 0.25 * k; g.userData.arm.rotation.x = -0.5 + 0.6 * k; });
      // Gus hauling: lean back and forth, wings flapping once it gets heavy
      const pull = Math.sin(t * (strain ? 11 : 7));
      gus.position.set(GSILL.x - 0.12 * pull - 0.1 * strain, GSILL.y, GSILL.z);
      gus.rotation.set(0, 1.3, 0.22 + 0.18 * pull + 0.15 * strain);
      if (strain) { wings.forEach(c => c.scale.set(1, 1, 0.9)); gus.userData.flap(t, true); } else fold();
      const look = prog(t, wn.lift14 - 0.6, 0.4);
      head.rotation.set(0, 0.7 * look, -0.2 * (1 - look));
      const beak = V3(0.95, 1.1, 0).multiplyScalar(0.8).applyEuler(gus.rotation).add(gus.position);
      setRod(ropeFree, beak, V3(RPX, PUL_Y, RPZ + 0.15));
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true; gus.scale.setScalar(1);
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(GF).add(V3(-2.0 * (1 - landK), 0.5 * Math.sin(landK * Math.PI), -0.3 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.02 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // ======================= CAMERA =======================
  const fA = t => lerp(-1.02, -0.92, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [Math.cos(a), Math.sin(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');
  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { cam.rotateY(0.006 * Math.sin(t * 4.7) + 0.003 * Math.sin(t * 11.3)); cam.rotateX(0.005 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  const hookPos = cat([[5, 2.35, N.z - RR - 125], [2.5, 2.4, N.z - RR - 82], [1, 2.9, N.z - RR - 45], [0.5, 8, N.z - RR - 25], [0, 16, N.z - RR - 9], [0, 22, N.z - RR + 4]]);
  const hookLook = cat([[0, 0.9, N.z - RR - 95], [0, 1.0, N.z - RR - 55], [0, 2.5, N.z - RR - 15], [0, 5, N.z - RR + 20], [0, 4, N.z - 5], [0, 1, N.z + 10]]);
  dir
    // S0 hook: skim low over the crowd on the road, rise over the gate into the empty city
    .follow(T0(0), (t, u) => { const k = 0.82 * u + 0.18 * u * u, w = (1 - clamp((u - 0.55) / 0.3)) * Math.sin(u * 9); const P = hookPos.getPoint(k), L = hookLook.getPoint(k), b = ease.inOut(clamp((u - 0.5) / 0.35)); return { pos: [P.x + 3.2 * w, P.y, P.z], look: [lerp(P.x - 4 * w, L.x, b), lerp(-1.2, L.y, b), lerp(P.z + 13, L.z, b)] }; }, { fov: 72 })
    // S1 orbit high as the houses pop in from the centre
    .follow(T0(1), (t, u) => { const k = ease.cruise(u), a = lerp(-1.0, 0.15, k), R = lerp(98, 80, k), y = lerp(50, 44, k); return { pos: [N.x + Math.sin(a) * R, y, N.z - Math.cos(a) * R], look: [N.x, 0, N.z + 6] }; }, { fov: 66 })
    // S2 low outside the gate, over the waiting crowd
    .follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [N.x + lerp(-24, -15, k), lerp(4.2, 7.5, k), N.z - RR - lerp(36, 26, k)], look: [N.x + 4, lerp(6, 9, k), N.z - 20] }; }, { fov: 64 })
    // S3-S4 orbit the timber stack as it rises, wobbles and smokes
    .follow(T0(3), (t, u) => { const k = ease.cruise(u), a = lerp(-0.55, 0.35, k), R = lerp(40, 31, k); return { pos: [Math.sin(a) * R, lerp(5, 12, k), -Math.cos(a) * R], look: [0, lerp(8, 13, k), 0] }; }, { fov: 64 })
    // S5 close on the brick-faced concrete wall section, insula rising behind
    .follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(1.2, -0.4, k), lerp(4.2, 4.6, k), lerp(-23.4, -22.6, k)], look: [lerp(-5.2, -6.0, k), lerp(1.0, 1.6, k), DWZ] }; }, { fov: 58 })
    // S6 low in the piazza looking up as the block overshoots and snaps down to the cap
    .follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-13, -8, k), lerp(1.8, 4.0, k), lerp(-31, -26, k)], look: [-3, lerp(11, 13, k), -10] }; }, { fov: 68 })
    // S7 dolly along the shopfronts as the shutters lift
    .follow(T0(7), (t, u) => { const k = ease.cruise(u), x = lerp(-15, 3, k); return { pos: [x, 1.85, -18.3], look: [x + 4.5, 2.5, -12] }; }, { fov: 62 })
    // S8 push into the hero shop and up to the mezzanine
    .follow(T0(8), (t, u) => { const k = ease.cruise(u), p = cat8.getPoint(k), l = cat8L.getPoint(k); return { pos: p.toArray(), look: l.toArray() }; }, { fov: 64 })
    // S9 high above as the courtyard is hollowed out and the shutters open
    .follow(T0(9), (t, u) => { const k = ease.cruise(u), a = lerp(-0.45, 0.4, k), R = lerp(20, 15, k); return { pos: [Math.sin(a) * R, lerp(40, 33, k), -Math.cos(a) * R], look: [0, 3, 1] }; }, { fov: 66 })
    // S10 front of the cutaway, at the first floor
    .follow(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(76.6, 81.8, k), lerp(8.6, 6.5, k), lerp(-53, -49.2, k)], look: [lerp(79, 80.6, k), lerp(5.6, 6.2, k), -40] }; }, { fov: 60 })
    // S11-S12 rise with the water carrier, then across the shrinking rooms
    .follow(T0(11), (t, u) => { const k = ease.cruise(u), cy = carrierPos(Math.min(t, T1(SN.water))).y; const yE = carrierPos(T1(SN.water)).y + 1.9; const y = t < T1(SN.water) ? cy + 1.9 : lerp(yE, LB[4] + 2.6, ease.inOut(clamp((t - T1(SN.water)) / D(SN.cheap)))); const x = lerp(87.4, 81.5, ease.inOut(clamp((t - T0(SN.cheap) + 0.4) / (D(SN.cheap) + 0.2)))); return { pos: [x, y - 0.9, -52.8 + 1.0 * k], look: [x - 1.0, y - 1.0, -41] }; }, { fov: 62 })
    // S13 crane up from the basin along the rope to Gus at the top window
    .follow(T0(13), (t, u) => { const k = ease.cruise(u), b = buckets[0].position.y; return { pos: [lerp(-2.0, -1.2, k), lerp(1.5, 11.5, k), lerp(-2.2, -2.6, k)], look: [lerp(1.4, 1.1, k), lerp(b - 0.2, GSILL.y + 0.6, ease.inOut(k)), 3.3] }; }, { fov: 58 })
    // S14 across the courtyard: buckets on every floor, Gus straining
    .follow(T0(14), (t, u) => { const k = ease.cruise(u); const z = ease.inOut(clamp((u - 0.55) / 0.45)); return { pos: [lerp(-3.4, -1.6, z), lerp(11.6, 14.8, z), lerp(-3.0, -2.2, z)], look: [lerp(1.2, 1.1, z), lerp(12.8, 16.6, z), 3.6] }; }, { fov: 62 })
    // S15 Ostia today: low along the street as the upper floors crumble away
    .follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-24, -10, k), lerp(1.7, 2.6, k), lerp(-19.6, -19.0, k)], look: [lerp(-8, 4, k), lerp(4.5, 5, k), -10] }; }, { fov: 62 })
    // S16 the finale: rise up the front as the floors rebuild and the balcony slides out
    .follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(7, 2, k), lerp(2.2, 15, k), lerp(-31, -36, k)], look: [lerp(2, 0, k), lerp(5, 11, k), -12] }; }, { fov: 64 })
    // S17 golden reveal from the piazza
    .follow(T0(17), (t, u) => { const k = ease.cruise(u), a = lerp(-0.42, -0.12, k), R = lerp(38, 33, k); return { pos: [Math.sin(a) * R, lerp(7, 12, k), -Math.cos(a) * R], look: [0, 10, -2] }; }, { fov: 60 })
    // S18 Gus on the kerb, camera gliding toward him
    .follow(T0(18), (t, u) => {
      const d = lerp(8.75, 8.45, clamp((t - T0(18)) / (END - T0(18)))), cy = GF.y + 2.35;
      const [dx, dz] = camDirF(t);
      return { pos: [GF.x + dx * d, cy, GF.z + dz * d], look: [GF.x, cy, GF.z] };
    }, { fov: 34 });
  const cat8 = cat([[HS + 0.9, 1.8, -17.2], [HS + 0.6, 2.0, -13.6], [HS + 0.35, 2.25, -11.9], [HS + 0.25, 2.7, -10.7], [HS + 0.2, 3.4, -9.9]]);
  const cat8L = cat([[HS, 1.6, -9], [HS, 2.2, -8], [HS - 0.2, 2.9, -7.4], [HS - 0.4, 3.0, -7.2]]);

  dir.punch([wn.million, wn.runs, wn.islands, wn.fire, wn.concrete, wn.n70, wn.n20, wn.taber, wn.mezz, wn.hollow, wn.best, wn.lifts, wn.cheaper, wn.lift14, wn.thousand, wn.balcony, T0(17) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.fall + 0.6, type: 'thud' }, { t: wn.n70 + 0.2, type: 'thud' }, { t: wn.hollow + 0.6, type: 'thud' }, { t: wn.ostia + 0.4, type: 'thud' }, { t: wn.lift14, type: 'ding' }, { t: T0(17) + 0.3, type: 'ding' });

  // ======================= camera safety check =======================
  const blocked = (p, t) => {
    if (p.y < 0.5) return 'ground';
    for (const b of occB) if (t >= b[6] && t < b[7] && p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5]) return b[8];
    if (!ringOn(t)) {
      const top = stackTop(t) + (roof.visible ? 1.6 : 0) + 0.5;
      const inFoot = p.x > -16.6 && p.x < 16.6 && p.z > -12.6 && p.z < 12.6;
      const inCourt = p.x > -5.5 && p.x < 5.5 && p.z > -3.5 && p.z < 3.5 && infillDrop(t) > 0.99;
      const inShop = t >= T0(SN.mezz) && t < T0(SN.court) && p.x > HS - 1.6 && p.x < HS + 1.6 && p.z > -12.6 && p.z < -6.6 && p.y < (p.z > -11.4 ? LH[0] - 0.4 : DOORH - 0.3) && !(p.z > -9.3 && p.y > MZY - 0.3 && p.y < MZY + 0.4);
      if (t >= T0(SN.brick) && inFoot && p.y < top && !inCourt && !inShop) return 'insula';
      if (t >= T0(SN.stack) && t < T0(SN.brick) && inFoot && p.y < 20) return 'stack';
      if (p.x > 74.6 && p.x < 89.4 && p.z > -45.3 && p.z < -37.6 && p.y < TOP + 1.2) return 'diorama';
    } else {
      if (Math.hypot(p.x - N.x, p.z - N.z) > RR - 3 && Math.hypot(p.x - N.x, p.z - N.z) < RR + 4 && p.y < 12) return 'wall';
      if (Math.hypot(p.x - N.x, p.z - N.z) < RR && p.y < 8) return 'houses';
      for (const o of hcData) if (Math.abs(p.x - o.qx) < 0.6 && Math.abs(p.z - Math.min(o.z0 + o.v * (t + 2), o.qz)) < 0.6 && p.y < 2.2) return 'person';
    }
    if (gus.visible && p.distanceTo(gus.position) < 1.0) return 'gus';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`insula: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`insula: camera check done, ${nBlk} blocked samples`);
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
      console.error(`insula: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
