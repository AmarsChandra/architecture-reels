// Villa La Rotonda — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Hilltop plateau (y = 0, r = 52) at the origin; the hill falls to the plain (y = -25) by r = 200.
// World: +z = south, -z = north, +x = east. The villa group starts squared to the compass and turns 45 deg in S12.
// Villa local frame: front porch faces +z; block 24 x 24, piano nobile floor y = 3, porch stairs reach z = 25.7.
import { instBoxes, puffs, folk, withFollow, placeHud, wgeo, wbox, stuccoTex, ashlarTex, grassTex, fieldTex, gravelTex, tileTex, matTex } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4) => { const w = W.find(x => x.s >= T0(i) - 0.05 && re.test(x.w)); return w && w.s < (S[i + 1] ? S[i + 1].t0 : END) ? w.s : T0(i) + d; };
  const pop = (o, t, t0, dur = 0.4) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const inS = (t, a, b = a) => t >= T0(a) && t < (S[b + 1] ? T0(b + 1) : END + 1);
  scene.fog.near = 600; scene.fog.far = 3600;
  camera.far = 6000; camera.updateProjectionMatrix();

  // ---------------- word cues ----------------
  const wViews = wAt(/^views/i, 0, 3.6);
  const w1567 = wAt(/^(1567|fifteen)/i, 1, 0.3), wRiver = wAt(/^river/i, 1, 3.0), wCity = wAt(/^city/i, 1, 3.6), wFarms = wAt(/^farm/i, 1, 4.2);
  const wNormal = wAt(/^normal/i, 2, 1.4), wPorch2 = wAt(/^porch/i, 2, 2.6);
  const wBehind = wAt(/^behind/i, 3, 1.6), wWood = wAt(/^wood/i, 3, 3.6);
  const wBack4 = wAt(/^back/i, 4, 1.0), wTwo = wAt(/^(two|2)/i, 4, 2.6);
  const wThird = wAt(/^third/i, 5, 1.9), wFourth = wAt(/^(fourth|four|4)/i, 5, 2.7);
  const wSquare = wAt(/^square/i, 6, 1.0), wAll4 = wAt(/^(four|4)/i, 6, 2.8);
  const wSix = wAt(/^(six|6)/i, 7, 0.9), wStair7 = wAt(/^stair/i, 7, 2.2), wTemple = wAt(/^temple/i, 7, 3.4);
  const wNoBack = wAt(/^back/i, 8, 1.5), wMeet = wAt(/^meet/i, 8, 3.0);
  const wRound = wAt(/^round/i, 9, 2.2), wDome9 = wAt(/^dome/i, 9, 3.0);
  const wPass = wAt(/^passage/i, 10, 0.5), wThrough = wAt(/^through/i, 10, 3.2);
  const wShadow = wAt(/^shadow/i, 11, 2.0);
  const wTurn = wAt(/^turn/i, 12, 0.6), w45 = wAt(/^(45|forty)/i, 12, 1.2), wSun12 = wAt(/^sun/i, 12, 4.3);
  const wMat = wAt(/^mat/i, 13, 1.0), wSpots = wAt(/^spots/i, 13, 1.6), wThree = wAt(/^(three|3)/i, 13, 2.0), wWaddle = wAt(/^waddle/i, 13, 3.2);
  const wNear = wAt(/^near/i, 14, 2.5), wFar = wAt(/^far/i, 14, 3.6);
  const wLow = wAt(/^low/i, 15, 1.4), wSame = wAt(/^same/i, 15, 3.4);
  const wCopied = wAt(/^copi|^cop/i, 16, 1.4), wLook = wAt(/^lookalike/i, 16, 2.6);

  // ---------------- materials ----------------
  const stuccoMat = new THREE.MeshStandardMaterial({ map: stuccoTex(3), roughness: 0.9 });
  const stuccoWarm = new THREE.MeshStandardMaterial({ map: stuccoTex(8, '#f2e2c4'), roughness: 0.9 });
  const ashlarMat = new THREE.MeshStandardMaterial({ map: ashlarTex(5), roughness: 0.95 });
  const colMat = kit.mat(0xf6f1e6, { roughness: 0.7 });
  const colHi = kit.mat(0xffe27a, { emissive: 0xffb400, emissiveIntensity: 0.55, unique: true });
  const trimMat = kit.mat(0xfbf8f0, { roughness: 0.7 });
  const winMat = kit.mat(0x34444e, { roughness: 0.5 });
  const shutterMat = kit.mat(0x5f7a5a, { roughness: 0.8 });
  const tT = tileTex(13); tT.repeat.set(6, 3);
  const roofMat = new THREE.MeshStandardMaterial({ map: tT, roughness: 0.85, flatShading: true });
  const tT2 = tileTex(19); tT2.repeat.set(10, 3);
  const domeMat = new THREE.MeshStandardMaterial({ map: tT2, roughness: 0.85 });
  const floorMat = kit.mat(0xe8d2b0, { roughness: 0.8 });
  const hallFloorMat = kit.mat(0xd9b98a, { roughness: 0.7 });
  const stepMat = kit.mat(0xe9e2d2, { roughness: 0.9 });
  const gravelT = gravelTex(11); gravelT.repeat.set(3, 8);
  const gravelMat = new THREE.MeshStandardMaterial({ map: gravelT, roughness: 1 });
  const cypMat = kit.mat(0x3f6a3a, { roughness: 1, flatShading: true });
  const vineMat = kit.mat(0x6f9a3e, { roughness: 1, flatShading: true });
  const postMat = kit.mat(0x6b5236);
  const tunics = [0x7a2e3a, 0x2f4f7a, 0x8a6a48, 0xe8dcc0, 0x4e6a3a, 0xc0703a, 0x5a4a6a];

  // solids for the camera-inside-geometry check
  const solids = [];
  const solid = m => { solids.push(m); return m; };

  // ---------------- the hill ----------------
  const PLAT = 52, HR = 200, HD = 25;
  const hillY = (x, z) => { const r = Math.hypot(x, z); if (r <= PLAT) return 0; if (r >= HR) return -HD; const u = (r - PLAT) / (HR - PLAT); return -HD * u * u * (3 - 2 * u); };
  { const pts = []; for (let r = 0; r <= HR + 0.1; r += 4) pts.push(new THREE.Vector2(r, hillY(r, 0))); pts.push(new THREE.Vector2(HR + 30, -HD - 0.3)); pts.reverse();
    const g = new THREE.LatheGeometry(pts, 96); const col = [], pa = g.attributes.position, hr = rng(4);
    for (let i = 0; i < pa.count; i++) { const y = pa.getY(i), k = clamp(-y / HD), n = hr() * 0.08; col.push(0.92 + 0.08 * k + n, 0.95 + n, 0.85 + n); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    { const uv = g.attributes.uv; for (let i = 0; i < pa.count; i++) uv.setXY(i, pa.getX(i) / 7, pa.getZ(i) / 7); }
    const ht = grassTex(23, false); ht.repeat.set(1, 1);
    const hill = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: ht, vertexColors: true, roughness: 1, flatShading: true })); hill.receiveShadow = true; scene.add(hill); }
  { const lt = grassTex(7); lt.repeat.set(14, 14);
    const lawn = new THREE.Mesh(new THREE.CircleGeometry(PLAT - 0.5, 64), new THREE.MeshStandardMaterial({ map: lt, roughness: 1 })); lawn.rotation.x = -Math.PI / 2; lawn.position.y = 0.03; lawn.receiveShadow = true; scene.add(lawn); }
  // farmland plain
  { const ft = fieldTex(7); ft.repeat.set(60, 60);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000), new THREE.MeshStandardMaterial({ map: ft, roughness: 1 })); f.rotation.x = -Math.PI / 2; f.position.y = -HD - 0.05; f.receiveShadow = true; scene.add(f); }
  // river (to the south), river road, boats
  const RZ = 320;
  { const rv = new THREE.Mesh(new THREE.PlaneGeometry(8000, 42), kit.mat(0x5fa3c4, { roughness: 0.25, metalness: 0.1 })); rv.rotation.x = -Math.PI / 2; rv.position.set(0, -HD + 0.08, RZ); scene.add(rv);
    for (const dz of [-23, 23]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(8000, 4), kit.mat(0x7c9a54)); b.rotation.x = -Math.PI / 2; b.position.set(0, -HD + 0.06, RZ + dz); scene.add(b); }
    const rd = new THREE.Mesh(new THREE.PlaneGeometry(8000, 6), gravelMat); rd.rotation.x = -Math.PI / 2; rd.position.set(0, -HD + 0.07, RZ - 34); rd.receiveShadow = true; scene.add(rd); }
  const boats = [0, 1, 2, 3].map(k => { const g = new THREE.Group(); scene.add(g);
    kit.box(g, [9, 1.2, 3], 0x7a5434, [0, 0, 0]); kit.box(g, [2.5, 1.2, 2.4], 0xd9c9a3, [-2, 1.2, 0]);
    const mast = kit.box(g, [0.3, 8, 0.3], 0x5a3e26, [1.5, 1.2, 0]); const sail = kit.box(g, [0.12, 5.5, 4.2], 0xf2ead8, [1.7, 3, 0]); sail.rotation.y = Math.PI / 2;
    g.userData = { x0: -500 + k * 260, v: (k % 2 ? -1 : 1) * 4, z: RZ + (k % 2 ? 9 : -8) }; return g; });
  // road from the hilltop down the south slope to the river road
  const ROADX = 16;
  { const pts = [], n = 80; for (let i = 0; i <= n; i++) { const z = PLAT - 4 + i * (RZ - 34 - PLAT + 4) / n; pts.push(z); }
    const pos = [], uv = [], idx = [];
    pts.forEach((z, i) => { const y = hillY(ROADX, z) + 0.09; pos.push(ROADX - 3, y, z, ROADX + 3, y, z); uv.push(0, z / 6, 1, z / 6); if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, gravelMat); m.receiveShadow = true; scene.add(m); }
  // vineyard rows on the south slope (run downhill along z; a clear aisle at x = 0 for the hook)
  { const L = [], P = [], SO = [], GR = [], vr = rng(12);
    for (let x = -37.5; x <= 37.5; x += 3) { if (Math.abs(x - ROADX) < 4.5) continue;
      for (let z = 58; z < 196; z += 2) { const y0 = hillY(x, z - 1), y1 = hillY(x, z + 1), y = (y0 + y1) / 2, sl = Math.atan2(y0 - y1, 2);
        L.push({ p: [x, y + 0.75, z], s: [0.55 + vr() * 0.2, 1.0 + vr() * 0.3, 2.05], rx: -sl, c: [0x6f9a3e, 0x7fa848, 0x5e8a36][Math.floor(vr() * 3)] });
        SO.push({ p: [x, y + 0.04, z], s: [1.5, 0.06, 2.05], rx: -sl, c: [0x8a6a48, 0x7a5a3a, 0x9a7a52][Math.floor(vr() * 3)] });
        for (const q of [-1, 1]) if (vr() < 0.7) GR.push({ p: [x + q * 0.36, y + 0.35 + vr() * 0.5, z - 0.8 + vr() * 1.6], s: [0.22, 0.3, 0.22], c: [0x4a2a5a, 0x5a3468, 0x3a2248][Math.floor(vr() * 3)] });
        if (Math.round(z) % 4 === 0) P.push({ p: [x, y + 0.75, z + 1], s: [0.14, 1.5, 0.14], c: 0x5b4226 }); } }
    const vt = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = rng(5); g.fillStyle = '#dfe8cf'; g.fillRect(0, 0, 64, 64);
      for (let k = 0; k < 90; k++) { const v = r(); g.fillStyle = v < 0.5 ? 'rgba(40,70,20,0.55)' : 'rgba(255,255,220,0.5)'; g.beginPath(); g.arc(r() * 64, r() * 64, 2 + r() * 4, 0, 7); g.fill(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    instBoxes(scene, new THREE.MeshStandardMaterial({ map: vt, roughness: 1, flatShading: true }), L); instBoxes(scene, kit.mat(0xffffff), P, false);
    instBoxes(scene, kit.mat(0xffffff, { roughness: 1 }), SO, false); instBoxes(scene, kit.mat(0xffffff, { roughness: 0.6 }), GR, false); }
  // cypresses and round trees: plateau rim (between the porch axes, before and after the turn), roadside, plain
  const cypGeo = new THREE.ConeGeometry(1, 1, 7);
  const cypress = (x, z, h = 11, parent = scene) => { const m = new THREE.Mesh(cypGeo, cypMat); m.scale.set(h * 0.13, h, h * 0.13); m.position.set(x, hillY(x, z) + h / 2 - 0.3, z); m.castShadow = true; parent.add(m); return m; };
  const rimTrees = [];
  for (let k = 0; k < 8; k++) { const a = (22.5 + 45 * k) * Math.PI / 180; for (const [dr, da, h] of [[0, 0, 12], [3.5, 0.05, 9.5], [3.5, -0.05, 10.5]]) { const r = 47 + dr; rimTrees.push(cypress(Math.cos(a + da) * r, Math.sin(a + da) * r, h)); } }
  for (let z = 70; z < 280; z += 13) { cypress(ROADX - 5, z, 9 + (z % 3)); cypress(ROADX + 5, z + 6, 10); }
  { const tr = rng(41);
    for (let n = 0; n < 260; n++) { const a = tr() * Math.PI * 2, r = 215 + tr() * 700, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(z - RZ) < 30) continue; kit.tree(scene, [x, -HD, z], 2 + tr() * 1.5); }
    for (let x = -1200; x < 1200; x += 14) for (const z of [RZ - 28, RZ + 28]) if (tr() > 0.3) kit.tree(scene, [x + tr() * 6, -HD, z + tr() * 3], 2.2 + tr()); }
  // the city to the north-west: ochre houses, tile roofs, towers, a big green roof
  const CITY = new THREE.Vector3(-430, -HD, -560);
  { const cr = rng(77), Wl = [], Rf = [];
    for (let i = 0; i < 26; i++) for (let j = 0; j < 18; j++) { if (cr() < 0.18) continue; const x = CITY.x - 190 + i * 15 + cr() * 3, z = CITY.z - 130 + j * 15 + cr() * 3, w = 9 + cr() * 4, d = 9 + cr() * 4, h = 7 + cr() * 9;
      Wl.push({ p: [x, -HD + h / 2, z], s: [w, h, d], c: [0xf0dcb4, 0xe8c79a, 0xf4e6cc, 0xdcb48a][Math.floor(cr() * 4)] });
      Rf.push({ p: [x, -HD + h + 1.6, z], s: [w * 0.74, 3.2, d * 0.74], ry: Math.PI / 4, c: [0xb4583a, 0xa84e34, 0xc0673e][Math.floor(cr() * 3)] }); }
    instBoxes(scene, kit.mat(0xffffff, { roughness: 0.9 }), Wl); instBoxes(scene, kit.mat(0xffffff, { roughness: 0.9, flatShading: true }), Rf, true, (() => { const g = new THREE.ConeGeometry(0.71, 1, 4); return g; })());
    for (const [dx, dz, h] of [[-30, 10, 62], [60, -40, 48], [-110, -60, 40], [120, 40, 44]]) kit.box(scene, [7, h, 7], 0xe0c49a, [CITY.x + dx, -HD, CITY.z + dz]);
    const bas = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 60, 18, 1, false, 0, Math.PI), kit.mat(0x6fa392, { roughness: 0.6 })); bas.rotation.z = Math.PI / 2; bas.position.set(CITY.x + 10, -HD + 22, CITY.z + 30); scene.add(bas);
    kit.box(scene, [62, 22, 30], 0xf2e6cc, [CITY.x + 10, -HD, CITY.z + 30]); }
  // distant hills and clouds
  { const mr = rng(21), mm = new THREE.MeshStandardMaterial({ color: 0x8fae78, flatShading: true, roughness: 1 }), mm2 = new THREE.MeshStandardMaterial({ color: 0x7f9c86, flatShading: true, roughness: 1 });
    for (let n = 0; n < 70; n++) { const a = n / 70 * Math.PI * 2 + mr() * 0.06; const d = 1500 + mr() * 1100, h = 120 + mr() * 260;
      const m = new THREE.Mesh(new THREE.ConeGeometry(h * (2 + mr()), h, 6 + Math.floor(mr() * 3)), n % 3 ? mm : mm2); m.position.set(Math.cos(a) * d, h / 2 - HD - 6, Math.sin(a) * d); m.rotation.y = mr() * 3; scene.add(m); }
    const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25, fog: false }), cr = rng(9);
    for (let n = 0; n < 26; n++) { const a = cr() * 6.28, d = 1500 + cr() * 900, g = new THREE.Group(); g.position.set(Math.cos(a) * d, 300 + cr() * 260, Math.sin(a) * d); scene.add(g);
      for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(30 + cr() * 35, 0), cm); m.position.set((k - 1.5) * 40 + cr() * 10, cr() * 14, cr() * 30); m.scale.y = 0.45; g.add(m); } g.lookAt(0, g.position.y, 0); } }

  // carts on the road
  const cart = (parent) => { const g = new THREE.Group(); parent.add(g);
    kit.box(g, [3, 0.9, 1.8], 0x8a6238, [-1.6, 0.8, 0]); kit.box(g, [3, 0.5, 1.9], 0xd9b45a, [-1.6, 1.7, 0]);
    for (const s of [1, -1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.2, 10), kit.mat(0x4a3626)); w.rotation.x = Math.PI / 2; w.position.set(-1.6, 0.6, s * 1.05); w.castShadow = true; g.add(w); }
    const horse = new THREE.Group(); horse.position.set(1.6, 0, 0); g.add(horse);
    kit.box(horse, [2.0, 0.9, 0.8], 0x7a4a2a, [0, 1.2, 0]); const nk = kit.box(horse, [0.5, 1.0, 0.45], 0x7a4a2a, [0.95, 1.6, 0]); nk.rotation.z = -0.5; kit.box(horse, [0.8, 0.4, 0.4], 0x6a3e22, [1.35, 2.15, 0]);
    const legs = []; for (const [dx, dz] of [[0.75, 0.25], [0.75, -0.25], [-0.75, 0.25], [-0.75, -0.25]]) { const p = new THREE.Group(); p.position.set(dx, 1.0, dz); horse.add(p); kit.box(p, [0.18, 1.0, 0.18], 0x5a3a20, [0, -1.0, 0]); legs.push(p); }
    const driver = folk(kit, g, 0x2f4f7a, 9); driver.position.set(-0.6, 1.05, 0); driver.scale.setScalar(0.9);
    g.userData.legs = legs; return g; };
  const carts = [0, 1, 2].map(k => { const c = cart(scene); c.userData.ph = k / 3; c.userData.dir = k % 2 ? -1 : 1; return c; });

  // =====================================================================
  // THE VILLA
  // =====================================================================
  const villa = new THREE.Group(); scene.add(villa);
  const B = 12;                                  // half side of the block
  const base = solid(wbox(villa, [24, 3, 24], ashlarMat, [0, 0, 0], 3));
  const floor = kit.box(villa, [23, 0.04, 23], 0, [0, 3, 0], { material: floorMat });
  // outer walls with a door on each axis; windows with pediment caps
  const walls = new THREE.Group(); villa.add(walls);
  const facade = [];
  for (let s = 0; s < 4; s++) { const g = new THREE.Group(); g.rotation.y = s * Math.PI / 2; walls.add(g); facade.push(g);
    for (const sx of [1, -1]) solid(wbox(g, [10.4, 8, 0.8], stuccoMat, [sx * (1.6 + 5.2 + 0.0), 3, B - 0.4], 3));
    wbox(g, [3.2, 2.5, 0.8], stuccoMat, [0, 8.5, B - 0.4], 3);
    for (const sx of [1, -1]) { const x = sx * 9.2;
      kit.box(g, [1.9, 3.2, 0.12], 0, [x, 4.6, B + 0.03], { material: trimMat }); kit.box(g, [1.35, 2.6, 0.14], 0, [x, 4.9, B + 0.06], { material: winMat });
      for (const q of [-1, 1]) kit.box(g, [0.6, 2.6, 0.12], 0, [x + q * 1.05, 4.9, B + 0.08], { material: shutterMat });
      kit.box(g, [2.3, 0.3, 0.45], 0, [x, 7.9, B + 0.1], { material: trimMat });
      kit.box(g, [1.0, 0.8, 0.12], 0, [x, 1.1, B + 0.03], { material: winMat });
      kit.box(g, [1.2, 1.0, 0.12], 0, [x, 11.6, B + 0.33], { material: winMat }); } }
  // interior: passages, rooms, round hall
  const interior = new THREE.Group(); villa.add(interior);
  const HALLR = 5.7, PW = 1.8;
  for (let s = 0; s < 4; s++) { const g = new THREE.Group(); g.rotation.y = s * Math.PI / 2; interior.add(g);
    for (const sx of [1, -1]) {
      solid(wbox(g, [0.4, 8, B - 0.8 - HALLR + 0.4], stuccoWarm, [sx * PW, 3, (HALLR + B - 0.8) / 2 - 0.2], 3));            // passage walls
      solid(wbox(g, [0.35, 8, B - 0.8 - PW], stuccoWarm, [sx * 7, 3, (PW + B - 0.8) / 2], 3));                                  // room walls
      solid(wbox(g, [7 - PW, 8, 0.35], stuccoWarm, [sx * (PW + 7) / 2, 3, 7], 3)); } }
  const hallArcs = [];
  { const g0 = Math.asin((PW + 0.2) / HALLR);
    for (let q = 0; q < 4; q++) { const a0 = q * Math.PI / 2 + g0, a1 = (q + 1) * Math.PI / 2 - g0;
      const sh = new THREE.Shape(); sh.absarc(0, 0, HALLR + 0.4, a0, a1, false); sh.absarc(0, 0, HALLR, a1, a0, true);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 8, bevelEnabled: false, curveSegments: 18 }); geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, stuccoWarm); m.position.y = 3; m.castShadow = m.receiveShadow = true; villa.add(m); hallArcs.push(m); } }
  const hallFloor = new THREE.Mesh(new THREE.CircleGeometry(HALLR, 40), hallFloorMat); hallFloor.rotation.x = -Math.PI / 2; hallFloor.position.y = 3.05; villa.add(hallFloor);
  const hallStar = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.8, 40), kit.mat(0xa8784a)); hallStar.rotation.x = -Math.PI / 2; hallStar.position.y = 3.07; villa.add(hallStar);
  // upper: cornice, attic, roof, drum, dome, lantern
  const upper = new THREE.Group(); villa.add(upper);
  kit.box(upper, [25.4, 0.5, 25.4], 0, [0, 11, 0], { material: trimMat });
  const attic = wbox(upper, [24.4, 2.2, 24.4], stuccoMat, [0, 11.5, 0], 3);
  kit.box(upper, [25.2, 0.35, 25.2], 0, [0, 13.6, 0], { material: trimMat });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(18.0, 4.4, 4), roofMat); roof.rotation.y = Math.PI / 4; roof.position.y = 13.95 + 2.2; roof.castShadow = roof.receiveShadow = true; upper.add(roof);
  const drumG = new THREE.Group(); upper.add(drumG);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 6.6, 4.2, 40), stuccoMat); drum.position.y = 14.4 + 2.1; drum.castShadow = drum.receiveShadow = true; drumG.add(drum);
  const drumRing = new THREE.Mesh(new THREE.CylinderGeometry(6.85, 6.85, 0.4, 40), trimMat); drumRing.position.y = 18.5; drumG.add(drumRing);
  const steps = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.75, 0.7, 40), domeMat); steps.position.y = 18.95; drumG.add(steps);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6.4, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), domeMat); dome.position.y = 19.2; dome.castShadow = true; drumG.add(dome);
  const lantern = new THREE.Group(); drumG.add(lantern);
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.1, 1.6, 16), trimMat); c.position.y = 0.8; c.castShadow = true; lantern.add(c);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.0, 16), domeMat); cap.position.y = 2.1; lantern.add(cap); }
  let domeK = 1;
  const setDome = k => { domeK = k; dome.scale.set(1, k, 1); lantern.position.y = 19.2 + 6.4 * k - 0.1; };
  setDome(1);
  // drum windows
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; const w = kit.box(drumG, [1.0, 1.8, 0.2], 0, [Math.cos(a) * 6.62, 15.6, Math.sin(a) * 6.62], { material: winMat }); w.rotation.y = -a + Math.PI / 2; }

  // porches (one group per side, built facing +z then rotated)
  const porches = [];
  for (let s = 0; s < 4; s++) {
    const g = new THREE.Group(); g.rotation.y = s * Math.PI / 2; villa.add(g);
    const P = { g, steps: [], cheeks: [], cols: [], top: new THREE.Group(), walls: [] };
    P.podium = solid(wbox(g, [16, 3, 6.6], ashlarMat, [0, 0, B + 3.3], 3));
    kit.box(g, [15.6, 0.05, 6.4], 0, [0, 3, B + 3.3], { material: floorMat });
    for (let k = 0; k < 12; k++) { const h = 3 - k * 0.25, z = B + 6.6 + (k + 0.5) * 0.6;
      const st = kit.box(g, [12, h, 0.62], 0, [0, 0, z], { material: stepMat }); P.steps.push(st);
      if (k % 2 === 0) for (const sx of [1, -1]) { const ch = kit.box(g, [0.9, h + 0.75, 1.24], 0, [sx * 6.45, 0, z + 0.3], { material: stuccoMat }); P.cheeks.push(ch); } }
    for (let i = 0; i < 6; i++) { const cg = new THREE.Group(); cg.position.set(-6.25 + i * 2.5, 3, B + 5.8); g.add(cg);
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.5, 7.3, 14), colMat); sh.position.y = 0.3 + 3.65; sh.castShadow = sh.receiveShadow = true; cg.add(sh);
      kit.box(cg, [1.2, 0.3, 1.2], 0, [0, 0, 0], { material: trimMat });
      kit.box(cg, [1.3, 0.3, 0.9], 0, [0, 7.6, 0], { material: trimMat });
      for (const q of [-1, 1]) { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.95, 10), trimMat); v.rotation.x = Math.PI / 2; v.position.set(q * 0.55, 7.65, 0); cg.add(v); }
      solid(sh); P.cols.push(cg); }
    // side walls with an arch-like opening
    for (const sx of [1, -1]) {
      P.walls.push(solid(wbox(g, [0.8, 8, 2.2], stuccoMat, [sx * 7.6, 3, B + 1.1], 3)));
      P.walls.push(solid(wbox(g, [0.8, 8, 0.9], stuccoMat, [sx * 7.6, 3, B + 6.15], 3)));
      P.walls.push(wbox(g, [0.8, 2.4, 3.6], stuccoMat, [sx * 7.6, 8.6, B + 3.9], 3)); }
    // entablature + pediment
    g.add(P.top);
    solid(kit.box(P.top, [16.6, 1.3, 7.1], 0, [0, 10.9, B + 3.45], { material: trimMat }));
    { const sh = new THREE.Shape(); sh.moveTo(-8.6, 0); sh.lineTo(8.6, 0); sh.lineTo(0, 3.1); sh.lineTo(-8.6, 0);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 7.4, bevelEnabled: false }); const m = new THREE.Mesh(geo, [stuccoMat, roofMat]); m.position.set(0, 12.2, B - 0.2); m.castShadow = m.receiveShadow = true; P.top.add(m);
      const tym = new THREE.Shape(); tym.moveTo(-7.3, 0.4); tym.lineTo(7.3, 0.4); tym.lineTo(0, 2.55); tym.lineTo(-7.3, 0.4);
      const tm = new THREE.Mesh(new THREE.ShapeGeometry(tym), kit.mat(0xe2d6bc)); tm.position.set(0, 12.2, B + 7.22); P.top.add(tm);
      const oc = new THREE.Mesh(new THREE.CircleGeometry(0.6, 16), winMat); oc.position.set(0, 13.4, B + 7.24); P.top.add(oc); }
    // statues-free acroteria: small urns on the pediment
    for (const [x, y] of [[-8.3, 12.3], [8.3, 12.3], [0, 15.4]]) { const u = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 1.0, 10), trimMat); u.position.set(x, y + 0.5, B + 7.0); P.top.add(u); }
    // gravel path out to the rim
    const path = new THREE.Mesh(new THREE.PlaneGeometry(12, 26), gravelMat); path.rotation.x = -Math.PI / 2; path.position.set(0, 0.06, B + 13.7 + 13); path.receiveShadow = true; g.add(path);
    porches.push(P);
  }
  // porch build animation, k in [0, 1+]
  const buildPorch = (P, t, ta, dur = 2.2) => {
    const k = t < ta ? 0 : (t - ta) / dur;
    const podK = prog(k, 0, 0.18, ease.out); P.podium.scale.y = Math.max(0.001, podK); P.podium.position.y = 1.5 * podK; P.podium.visible = podK > 0.001;
    P.g.children.forEach(c => { if (c.geometry && c.geometry.parameters?.height === 0.05) c.visible = podK > 0.9; });
    P.steps.forEach((st, i) => { const sk = prog(k, 0.12 + i * 0.022, 0.12, ease.back); st.visible = sk > 0.01; st.scale.y = Math.max(0.01, sk); st.position.y = st.geometry.parameters.height * sk / 2; });
    P.cheeks.forEach((c, i) => { const sk = prog(k, 0.14 + i * 0.022, 0.12, ease.out); c.visible = sk > 0.01; c.scale.y = Math.max(0.01, sk); c.position.y = c.geometry.parameters.height * sk / 2; });
    P.cols.forEach((c, i) => { const ck = prog(k, 0.4 + i * 0.06, 0.16, ease.back); c.visible = ck > 0.01; c.scale.set(1, Math.max(0.01, ck), 1); });
    P.walls.forEach(w => { const wk = prog(k, 0.35, 0.2, ease.out); w.visible = wk > 0.01; w.scale.y = Math.max(0.01, wk); });
    const tk = prog(k, 0.78, 0.22, ease.out); P.top.visible = tk > 0.001; P.top.position.y = 14 * (1 - tk);
    return k;
  };
  // woodpile at the back (S3)
  const woodpile = new THREE.Group(); villa.add(woodpile);
  { const L = [], wr = rng(31); for (let row = 0; row < 7; row++) for (let n = 0; n < 34; n++) L.push({ p: [-9 + n * 0.55 + (row % 2) * 0.27, 0.27 + row * 0.47, -B - 2.2], s: [1, 1, 1], rx: Math.PI / 2, c: [0x9a6e42, 0x8a5e36, 0xb08050][Math.floor(wr() * 3)] });
    instBoxes(woodpile, kit.mat(0xffffff, { roughness: 1 }), L, true, new THREE.CylinderGeometry(0.26, 0.26, 2.2, 7));
    kit.box(woodpile, [20, 0.3, 3.2], 0x6b5236, [0, 3.4, -B - 2.2]); for (const x of [-9.8, 9.8]) kit.box(woodpile, [0.3, 3.4, 0.3], 0x6b5236, [x, 0, -B - 0.9]); }
  // surveyor pegs + string square on the empty hilltop (S0-S1)
  const survey = new THREE.Group(); scene.add(survey);
  { const cs = [[-12, -12], [12, -12], [12, 12], [-12, 12]];
    cs.forEach(([x, z]) => kit.box(survey, [0.25, 1.2, 0.25], 0xd8642a, [x, 0, z]));
    for (let i = 0; i < 4; i++) { const [a, b] = [cs[i], cs[(i + 1) % 4]]; kit.rod(survey, [a[0], 1.0, a[1]], [b[0], 1.0, b[1]], 0.04, 0xfff2c0); } }
  const surveyors = [0, 1].map(k => { const f = folk(kit, survey, tunics[k + 1], 500 + k); f.position.set(k ? 11 : -10, 0, k ? 13.5 : -13); f.rotation.y = k ? 2.4 : -0.8; return f; });
  // compass arrow on the north lawn (S11-S12)
  const compass = new THREE.Group(); compass.position.set(0, 0.12, -36); scene.add(compass);
  { const am = kit.mat(0xffd84a, { emissive: 0xffb400, emissiveIntensity: 0.5 });
    const sh = new THREE.Shape(); sh.moveTo(-0.8, 3); sh.lineTo(0.8, 3); sh.lineTo(0.8, -2); sh.lineTo(2.2, -2); sh.lineTo(0, -5.5); sh.lineTo(-2.2, -2); sh.lineTo(-0.8, -2); sh.lineTo(-0.8, 3);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.15, bevelEnabled: false }), am); m.rotation.x = -Math.PI / 2; compass.add(m);
    // letter N beyond the tip
    for (const [x, z, w, d, ry] of [[-1.1, -8.2, 0.5, 3, 0], [1.1, -8.2, 0.5, 3, 0], [0, -8.2, 0.5, 3.4, 0.6]]) { const b = kit.box(compass, [w, 0.15, d], 0, [x, 0, z], { material: am }); b.rotation.y = ry; } }
  // sun disc in the sky (S11-S12)
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(38, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe873, fog: false })); scene.add(sunDisc);
  const sunHalo = new THREE.Mesh(new THREE.SphereGeometry(64, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffd25a, fog: false, transparent: true, opacity: 0.4, depthWrite: false })); scene.add(sunHalo);
  // S9: ghost dome + light shaft over the round hall
  const ghostDome = new THREE.Mesh(new THREE.SphereGeometry(6.4, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.45, depthWrite: false, emissive: 0xffc860, emissiveIntensity: 0.4 })); villa.add(ghostDome);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 4.6, 15, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); villa.add(shaft);
  const hallGlow = new THREE.Mesh(new THREE.CircleGeometry(4.4, 32), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.5, depthWrite: false })); hallGlow.rotation.x = -Math.PI / 2; hallGlow.position.y = 3.1; villa.add(hallGlow);
  // S10: glowing guide lines along the passages
  const guides = [0, 1, 2, 3].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 1), kit.mat(0xffd84a, { emissive: 0xffb400, emissiveIntensity: 0.8 })); m.position.y = 3.12; villa.add(m); return { m, s }; });

  // people on the lawn
  const lawnFolk = [];
  for (let k = 0; k < 12; k++) { const f = folk(kit, scene, tunics[k % tunics.length], 600 + k); f.userData.r = 33 + (k % 3) * 3.5; f.userData.a0 = k * 0.52 + (k % 2) * 0.2; f.userData.v = (k % 2 ? 1 : -1) * 0.05; lawnFolk.push(f); }

  // ---------------- Gus gag (S13): local to the villa, at the front stair foot ----------------
  const GZ = B + 13.7 + 2.0;                         // just beyond the bottom step
  const gus = kit.pigeon(villa, 0.62); gus.visible = false;
  const gusWings = gus.children.filter(c => c.isGroup && c.userData.side);
  const matM = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7), new THREE.MeshStandardMaterial({ map: matTex(), roughness: 1 })); matM.rotation.x = -Math.PI / 2; matM.receiveShadow = true; villa.add(matM);
  const matRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.75, 14), kit.mat(0x7a4a2a)); matRoll.rotation.x = Math.PI / 2; matRoll.castShadow = true; villa.add(matRoll);
  const bubThree = kit.bubble(scene, 'Three more?!', [0, 0, 0], 0.85); bubThree.visible = false;
  const dustFx = puffs(villa, 16, 0xd8ccb0, { opacity: 0.6 });
  // ---------------- ending Gus (S18) ----------------
  const EP = new THREE.Vector3(-4.2, 0, B + 13.7 + 4.2);
  const gusF = kit.pigeon(villa, 1.0); gusF.visible = false;
  const wingsF = gusF.children.filter(c => c.isGroup && c.userData.side);
  const bobF = gusF.children.filter(c => c.isMesh && c.position.x > 0.4 && c.position.y > 0.8).map(m => ({ m, x0: m.position.x }));
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.62); bubNext.visible = false;
  // a few potted lemon trees along the stair foot (ending foreground detail)
  for (const [x, z] of [[-8.5, B + 14.5], [8.5, B + 14.5], [-8.5, B + 21], [8.5, B + 21]]) { const p = new THREE.Group(); p.position.set(x, 0, z); villa.add(p);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.4, 0.8, 12), kit.mat(0xb4583a)); pot.position.y = 0.4; pot.castShadow = true; p.add(pot);
    const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 0), kit.mat(0x5f8f3e, { flatShading: true })); cr.position.y = 1.7; cr.castShadow = true; p.add(cr);
    kit.box(p, [0.12, 0.9, 0.12], 0x6b5236, [0, 0.8, 0]);
    for (let n = 0; n < 5; n++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 4), kit.mat(0xf2d04a)); l.position.set(Math.cos(n * 1.3) * 0.7, 1.5 + (n % 3) * 0.25, Math.sin(n * 1.3) * 0.7); p.add(l); } }

  // ---------------- S16 lookalikes on distant hills ----------------
  const looks = [];
  const miniVilla = (parent) => { const g = new THREE.Group(); parent.add(g);
    kit.box(g, [24, 11, 24], 0xf0e6d4, [0, 0, 0]); const r = new THREE.Mesh(new THREE.ConeGeometry(17.5, 4, 4), roofMat); r.rotation.y = Math.PI / 4; r.position.y = 13; g.add(r);
    const d = new THREE.Mesh(new THREE.SphereGeometry(6.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), domeMat); d.scale.y = 0.6; d.position.y = 14.5; g.add(d);
    kit.box(g, [8, 3.5, 8], 0xf0e6d4, [0, 11, 0]);
    for (let s = 0; s < 4; s++) { const p = new THREE.Group(); p.rotation.y = s * Math.PI / 2; g.add(p);
      kit.box(p, [14, 3, 6], 0xe0d6c2, [0, 0, 15]); for (let i = 0; i < 6; i++) kit.box(p, [0.9, 7.5, 0.9], 0xfbf8f0, [-5.6 + i * 2.24, 3, 17]);
      kit.box(p, [15, 1.2, 6.5], 0xfbf8f0, [0, 10.5, 15]); const pd = new THREE.Mesh(new THREE.ConeGeometry(8, 3, 3), kit.mat(0xb4583a, { flatShading: true })); pd.rotation.set(Math.PI / 2, 0, 0); pd.scale.set(1, 6.4 / 3, 0.38); pd.position.set(0, 13.2, 15); p.add(pd);
      kit.box(p, [10, 1.5, 6], 0xe9e2d2, [0, 0, 21]); }
    return g; };
  { const lr = rng(88);
    for (let n = 0; n < 8; n++) { const a = (160 + n * 31) * Math.PI / 180, d = 330 + lr() * 120; const x = Math.cos(a) * d, z = Math.sin(a) * d;
      const mound = new THREE.Mesh(new THREE.CylinderGeometry(42, 120, 30, 9), new THREE.MeshStandardMaterial({ color: 0x86ac5c, flatShading: true, roughness: 1 })); mound.position.set(x, -HD + 12, z); mound.receiveShadow = true; scene.add(mound);
      const mv = miniVilla(scene); mv.position.set(x, -HD + 27, z); mv.rotation.y = lr() * 3; mv.userData.k = n; mv.visible = false; looks.push(mv);
      for (let k = 0; k < 7; k++) cypress(x + Math.cos(k * 0.9) * 56, z + Math.sin(k * 0.9) * 56, 12).position.y = 3.5; } }

  // ---------------- HUD labels ----------------
  const hudList = [];
  const hud = (text, a, b, ny, h = 0.075, opts = {}, nx = 0) => { const s = kit.label(scene, text, [0, 0, 0], 4, opts); s.visible = false; hudList.push([s, a, b, nx, ny, h]); return s; };
  hud('VIEWS ALL ROUND', wViews - 0.2, T0(1), 0.95, 0.095);
  hud('1567', w1567 - 0.05, T0(2), 0.95, 0.15, { color: '#ffd84a' });
  hud('ONE PORCH', wPorch2 - 0.1, T0(3), 0.95, 0.1);
  hud('THE BACK', wBehind - 0.3, T0(4), 0.95, 0.11, { color: '#ff7a5c' });
  hud('2 FRONTS', wTwo - 0.1, T0(5), 0.95, 0.12, { color: '#ffd84a' });
  hud('PORCH 3', wThird - 0.05, wFourth - 0.1, 0.95, 0.11);
  hud('PORCH 4', wFourth - 0.05, T0(6), 0.95, 0.11, { color: '#ffd84a' });
  hud('4 IDENTICAL FRONTS', wAll4 - 0.2, T0(7), 0.95, 0.07, { color: '#ffd84a' });
  hud('6 COLUMNS', wSix - 0.05, T0(8), 0.95, 0.11, { color: '#ffd84a' });
  hud('NO BACK?', wNoBack - 0.1, T0(9), 0.95, 0.11, { color: '#ff7a5c' });
  hud('ROUND HALL', wRound - 0.1, T0(10), 0.95, 0.1, { color: '#ffd84a' });
  hud('SEE-THROUGH', wThrough - 0.2, T0(11), 0.95, 0.1);
  hud('ALWAYS SHADY', wShadow - 0.1, T0(12), 0.95, 0.09, { color: '#9fd0ff' });
  hud('45°', w45 - 0.05, T0(13), 0.95, 0.15, { color: '#ffd84a' });
  hud('NEAR FIELDS', wNear - 0.1, wFar - 0.1, 0.95, 0.09);
  hud('FAR HILLS', wFar - 0.05, T0(15), 0.95, 0.1);
  hud('LOW DOME', wLow - 0.1, wSame - 0.1, 0.95, 0.1, { color: '#ffd84a' });
  hud('SAME ALL ROUND', wSame - 0.05, T0(16), 0.95, 0.08);
  hud('MOST COPIED', wCopied - 0.1, T0(17), 0.95, 0.1, { color: '#ffd84a' });
  hud('VILLA LA ROTONDA', T0(17) + 0.2, T0(18), 1.25, 0.1);
  hud('Vicenza, Italy', T0(17) + 0.8, T0(18), 0.88, 0.06);
  const qMark = kit.label(scene, '?', [0, 0, 0], 4, { color: '#ffd84a' }); qMark.visible = false;

  // =====================================================================
  // animation
  // =====================================================================
  let dir = null;
  const V3 = new THREE.Vector3();
  const L2W = (x, y, z) => villa.localToWorld(new THREE.Vector3(x, y, z)).toArray();
  const turnK = t => prog(t, wTurn - 0.1, 1.6, ease.inOut);
  const sunAt = (az, el) => new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  on(t => {
    // ---------- villa state ----------
    const rot = t < T0(12) ? 0 : turnK(t) * Math.PI / 4;
    villa.rotation.y = rot; villa.updateMatrixWorld(true);
    const built = t >= T0(2);
    villa.visible = built;
    survey.visible = t < T0(2);
    // block pops at the start of S2
    const bk = prog(t, T0(2) - 0.1, 0.7, ease.back);
    [base, floor, walls, interior, upper].forEach(o => o.scale.set(1, Math.max(0.01, t < T0(3) ? bk : 1), 1));
    // porches: front (S2), back (S4), east (S5 third), west (S5 fourth)
    const pT = [Math.max(T0(2) + 0.4, wPorch2 - 1.3), wBack4 - 0.6, wThird - 1.4, wFourth - 0.5];
    const pD = [2.0, 2.2, 1.6, 1.3];
    // porch s=1 is rotated +90deg about y: +z -> +x (east); s=2 -> -z (back); s=3 -> -x (west)
    const order = { 0: 0, 2: 1, 1: 2, 3: 3 };
    porches.forEach((P, s) => { const j = order[s]; buildPorch(P, t, pT[j], pD[j]); });
    woodpile.visible = t < wBack4 - 0.6 + 0.2; woodpile.position.x = 0;
    if (t > wBack4 - 1.0 && t < wBack4) woodpile.position.x = 0;
    // upper: no drum before S9 (plain roof); lifted off S8-S10; drum + tall dome from S11; dome lowers in S15
    const liftK = prog(t, T0(8) + 0.3, 1.4, ease.in);
    upper.visible = !(inS(t, 8, 10) && liftK >= 1);
    upper.position.y = inS(t, 8, 10) ? 34 * liftK : 0;
    drumG.visible = t >= T0(11);
    roof.scale.set(1, 1, 1);
    setDome(t < wLow - 0.2 ? 1 : lerp(1, 0.5, prog(t, wLow - 0.2, 1.0, ease.inOut)));
    // round hall: hidden before S9 (rooms with nowhere to meet), rises in S9
    const hk = t < T0(9) ? 0 : prog(t, T0(9) + 0.3, 0.9, ease.back);
    hallArcs.forEach(m => { m.visible = hk > 0.01; m.scale.set(1, 1, 1); m.position.y = 3 - 8 * (1 - Math.min(1, hk)); });
    hallFloor.visible = hallStar.visible = hk > 0.01;
    ghostDome.visible = inS(t, 9); ghostDome.position.y = 11 + 14 * (1 - prog(t, wDome9 - 0.6, 1.0, ease.out)); ghostDome.scale.y = 1;
    shaft.visible = inS(t, 9) && t > wDome9 - 0.2; shaft.position.y = 3 + 7.5; shaft.material.opacity = 0.28 * prog(t, wDome9 - 0.2, 0.5);
    hallGlow.visible = inS(t, 9, 10) && t > wDome9 - 0.2; hallGlow.material.opacity = 0.45 + 0.1 * Math.sin(t * 6);
    guides.forEach(({ m, s }) => { const k = prog(t, wPass - 0.2 + s * 0.15, 0.6, ease.out); m.visible = inS(t, 10) && k > 0.01; const len = (B - HALLR) * Math.max(0.01, k), a = s * Math.PI / 2;
      m.scale.set(1, 1, len); const r = HALLR + len / 2; m.position.set(Math.sin(a) * r, 3.12, Math.cos(a) * r); m.rotation.y = a; });
    // column highlight (S7) on the front porch
    porches[0].cols.forEach((c, i) => { const hi = inS(t, 7) && t > wSix - 0.2 + i * 0.16 && t < T0(8) - 0.2; c.children[0].material = hi ? colHi : colMat; });
    qMark.visible = false;
    if (inS(t, 8) && t > wNoBack - 0.1) { qMark.position.set(0, 3 + 4 + Math.sin(t * 5) * 0.4, 0); pop(qMark, t, wNoBack - 0.1); qMark.scale.multiplyScalar(1); }
    // compass + sun disc
    compass.visible = inS(t, 11, 12);
    // ---------- sun ----------
    const gk = prog(t, T0(15) + 0.1, 2.5);
    setGolden(gk); stage.hemi.intensity = (1.5 - 0.5 * gk) * (inS(t, 11, 12) ? 0.55 : 1);
    let sd;
    if (inS(t, 11)) { const u = prog(t, T0(11), S[11].t1 - T0(11) + 0.3, ease.linear); sd = sunAt(lerp(-0.25, Math.PI + 0.25, u), 0.12 + 0.42 * Math.sin(u * Math.PI)); }
    else if (inS(t, 12)) { const u = prog(t, wTurn + 1.3, Math.max(1.5, T0(13) - wTurn - 1.3), ease.linear); sd = sunAt(lerp(-0.4, Math.PI + 0.25, u), 0.12 + 0.42 * Math.sin(Math.max(0.15, u) * Math.PI)); }
    else sd = new THREE.Vector3(120 + 120 * gk, 200 - 140 * gk, 140).normalize();
    const focus = t < T0(1) ? new THREE.Vector3(0, -8, 90) : t < T0(2) ? new THREE.Vector3(-20, 0, 20) : new THREE.Vector3(0, 6, 0);
    sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(sd, 320);
    const ext = t < T0(2) ? 110 : inS(t, 16, 17) ? 120 : 70;
    if (sun.shadow.camera.right !== ext) { Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 10, far: 900 }); sun.shadow.camera.updateProjectionMatrix(); }
    sunDisc.visible = sunHalo.visible = inS(t, 11, 12);
    sunDisc.position.copy(sd).multiplyScalar(900); sunHalo.position.copy(sunDisc.position);
    // ---------- props ----------
    boats.forEach(b => { b.position.set(b.userData.x0 + b.userData.v * t, -HD + 0.3, b.userData.z); b.rotation.y = b.userData.v > 0 ? 0 : Math.PI; });
    carts.forEach((c, k) => { const span = RZ - 34 - PLAT; const s = ((c.userData.ph * span + t * 2.4 * c.userData.dir) % span + span) % span; const z = PLAT + s; const x = ROADX + (c.userData.dir > 0 ? 1.4 : -1.4);
      c.position.set(x, hillY(x, z) + 0.05, z); c.rotation.y = c.userData.dir > 0 ? -Math.PI / 2 : Math.PI / 2; const sl = Math.atan2(hillY(x, z + 2) - hillY(x, z - 2), 4); c.rotation.z = c.userData.dir > 0 ? -sl : sl;
      c.userData.legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 8 + i * Math.PI / 2 + k) * 0.45)); });
    lawnFolk.forEach((f, k) => { f.visible = built; const a = f.userData.a0 + f.userData.v * t; f.position.set(Math.cos(a) * f.userData.r, 0, Math.sin(a) * f.userData.r); f.rotation.y = f.userData.v > 0 ? -a - Math.PI / 2 : -a + Math.PI / 2; f.userData.walk(t, true, 7); });
    surveyors.forEach((f, k) => { f.userData.walk(t, false); f.userData.arms.forEach((a, i) => (a.rotation.x = (i ? 1 : -1) * (0.4 + 0.25 * Math.sin(t * 4 + k)))); });
    looks.forEach((m, n) => { const ta = wCopied - 0.5 + n * 0.28; m.visible = t >= T0(16) && t > ta; m.scale.setScalar(1.5 * Math.max(0.01, t >= T0(17) ? 1 : prog(t, ta, 0.45, ease.back))); });

    // ---------- S13 Gus gag ----------
    const gOn = inS(t, 13);
    gus.visible = matM.visible = gOn; matRoll.visible = false; bubThree.visible = false;
    if (gOn) {
      const g0 = T0(13), uk = prog(t, g0 + 0.25, Math.max(1.0, wSpots - g0 - 0.5), ease.inOut);
      const rx = -1.7 + 3.4 * uk;
      matM.scale.set(Math.max(0.01, uk), 1, 1); matM.position.set(-1.7 + 1.7 * uk, 0.1, GZ); matM.visible = uk > 0.01;
      matRoll.visible = uk < 0.98; const rr = lerp(1, 0.35, uk); matRoll.scale.set(rr, 1, rr); matRoll.position.set(rx + 0.15, 0.3 * rr, GZ); matRoll.rotation.y = 0; matRoll.rotation.z = -uk * 12;
      // Gus pushes the roll (facing +x), then turns to the next staircase, then waddles off fast
      let gx = rx - 0.62, gz = GZ - 0.05, ry = 0, hop = Math.abs(Math.sin((t - g0) * 9)) * 0.05;
      if (t > wSpots - 0.2) { const lk = prog(t, wSpots - 0.2, 0.35); ry = lerp(0, 0.75, lk); hop = 0; gx = 1.7 - 0.62; }
      if (t > wSpots + 0.2 && t < wWaddle - 0.1) { const jk = Math.max(0, Math.sin((t - wSpots - 0.2) * 7)); hop = 0.18 * jk; }
      if (t >= wWaddle - 0.1) { const u = t - (wWaddle - 0.1); ry = 0.75; gx = 1.08 + Math.cos(0.75) * u * 2.4; gz = GZ - Math.sin(0.75) * u * 2.4; hop = Math.abs(Math.sin(u * 16)) * 0.1; }
      gus.position.set(gx, hop, gz); gus.rotation.set(0, ry, 0);
      gus.rotation.z = t >= wWaddle - 0.1 ? 0.12 * Math.sin((t - wWaddle) * 16) : t < wSpots - 0.2 ? -0.35 : 0;
      gus.userData.flap(t, t > wSpots + 0.2 && t < wWaddle - 0.1);
      if (!(t > wSpots + 0.2 && t < wWaddle - 0.1)) gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); }); else gusWings.forEach(w => w.scale.set(1, 1, 1));
      dustFx.userData.update(t, (i, tt) => { if (tt < wWaddle - 0.1) return null; const u = ((tt - wWaddle) * 2 + i / 16) % 1; const p = gus.position; return [p.x - 0.4 + Math.sin(i * 2.3) * 0.3 * u, 0.1 + u * 0.4, p.z + 0.3 * u + Math.cos(i * 1.7) * 0.2, 0.25 * (1 - u)]; });
    } else dustFx.userData.update(t, () => null);

    // ---------- S18 ending Gus ----------
    gusF.visible = t >= T0(18) - 0.05;
    if (dir) dir.apply(t);
    if (gusF.visible) {
      const k = prog(t, T0(18) - 0.05, 0.45, ease.out);
      gusF.position.set(EP.x, lerp(1.4, 0, k), EP.z);
      camera.updateMatrixWorld(); const cl = villa.worldToLocal(camera.position.clone()).sub(gusF.position); const face = Math.atan2(-cl.z, cl.x);
      gusF.rotation.set(0, face - 1.12, 0);
      if (k < 0.97) { wingsF.forEach(wg => wg.scale.set(1, 1, 1)); gusF.userData.flap(t, true); }
      else { gusF.userData.flap(t, false); wingsF.forEach(wg => { wg.rotation.x = 0.75 * wg.userData.side; wg.scale.set(1, 1, 0.5); }); gusF.position.y += Math.abs(Math.sin(t * 3)) * 0.03; }
      { const b = Math.max(0, Math.sin(t * 7)) * 0.12; bobF.forEach(o => (o.m.position.x = o.x0 + b)); }
    }
    camera.updateMatrixWorld();
    const crt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    if (gOn && t >= wThree - 0.1) { villa.updateMatrixWorld(true); const gp = gus.getWorldPosition(new THREE.Vector3()); bubThree.position.copy(gp).addScaledVector(crt, 0.3).add(new THREE.Vector3(0, 0.75, 0)); pop(bubThree, t, wThree - 0.1); }
    bubNext.visible = false;
    if (t >= T0(18) + 0.35) { villa.updateMatrixWorld(true); const gp = gusF.getWorldPosition(new THREE.Vector3()); bubNext.position.copy(gp).addScaledVector(crt, 0.75).add(new THREE.Vector3(0, 0.75, 0)); kit.popScale(bubNext, prog(t, T0(18) + 0.35, 0.45, ease.back)); }
    for (const [s, a, b, nx, ny, h] of hudList) { if (t < a || t >= b) { s.visible = false; continue; } placeHud(camera, s, nx, ny, h, prog(t, a, 0.4, ease.back)); }
  });

  // =====================================================================
  // camera
  // =====================================================================
  dir = withFollow(new Director(camera));
  // S0 hook: rush up the vineyard aisle onto the empty hilltop
  dir.follow(0, (t, u) => { const T1 = T0(1), tb = 3.05, zb = 200 - 48 * tb; const z = t < tb ? 200 - 48 * t : lerp(zb, 28, ease.out(clamp((t - tb) / (T1 - tb))) * 0.75 + 0.25 * clamp((t - tb) / (T1 - tb))), y = hillY(0, z) + 1.3 + 7 * prog(t, tb, T1 - tb), x = 0.35 * Math.sin(t * 2.2);
    const lz = z - 10; return { pos: [x, y, z], look: [-x, hillY(0, lz) + 0.3 + 2.5 * prog(t, 3.2, 1.6), lz] }; });
  // S1 sweep along the rim: river (south) round to the city (north-west)
  dir.follow(T0(1), (t, u) => { const k = ease.inOut(u); const a = lerp(1.05, 3.6, k); const r = lerp(34, 42, u);
    const p = [Math.cos(a - 0.35) * r, 4.5 + 2 * u, Math.sin(a - 0.35) * r]; return { pos: p, look: [Math.cos(a) * 420, -30, Math.sin(a) * 420] }; });
  // S2 naive house from the road side
  dir.add({ t0: T0(2), from: { pos: [12, 9, 80], look: [0, 6, 6] }, to: { pos: [3, 5.5, 46], look: [0, 7, 8] }, push: 0, drift: 0.22 });
  // S3 the back: plain wall + woodpile
  dir.add({ t0: T0(3), from: { pos: [20, 5.5, -34], look: [-2, 4, -12] }, to: { pos: [9, 4.2, -27], look: [-5, 4, -12] }, push: 0, drift: 0.12 });
  // S4 back porch builds
  dir.add({ t0: T0(4), from: { pos: [-10, 12, -60], look: [0, 5, -18] }, to: { pos: [-2, 7, -43], look: [0, 6, -16] }, push: 0, drift: 0.25 });
  // S5 high orbit: side porches
  dir.add({ t0: T0(5), orbit: { center: [0, 4, 0], radius: 64, radius2: 54, height: 34, height2: 28, a0: 0.4, a1: 1.3, lookY: 2 }, push: 0, drift: 0 });
  // S6 crane up to a near top-down
  dir.add({ t0: T0(6), from: { pos: [10, 40, 62], look: [0, 4, 0] }, to: { pos: [4, 92, 22], look: [0, 4, 0] }, push: 0, drift: 0.25 });
  // S7 dolly along the front colonnade
  dir.follow(T0(7), (t, u) => { const x = lerp(-10, 9, u); return { pos: [x, 6.5 - 0.8 * u, 22.5 - 0.6 * u], look: [x + 3.5, 7.2, 17.6] }; }, 50);
  // S8 roof lifts: high over the plan
  dir.add({ t0: T0(8), from: { pos: [34, 46, 40], look: [0, 4, 0] }, to: { pos: [16, 52, 22], look: [0, 4, 0] }, push: 0, drift: 0.2 });
  // S9-S10 over the round hall, dive in and fly out along the south passage to the hills
  { const t9 = T0(9), t10 = T0(10), t11 = T0(11);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(10.6, 30, 2.94), new THREE.Vector3(1.5, 12, 3), new THREE.Vector3(0, 5.4, -1.5), new THREE.Vector3(0, 5.2, 6), new THREE.Vector3(0, 5.2, 13), new THREE.Vector3(0, 5.3, 19), new THREE.Vector3(0, 6.2, 30), new THREE.Vector3(0, 7, 40)]);
    dir.follow(t9, (t, u) => {
      if (t < t10) { const k = (t - t9) / (t10 - t9); const a = 0.6 + 0.7 * k; return { pos: [Math.sin(a) * lerp(14, 11, k), lerp(42, 30, k), Math.cos(a) * lerp(14, 11, k)], look: [0, 3, 0] }; }
      const k = clamp((t - t10) / (t11 - t10)); const kk = 0.35 * k + 0.65 * ease.inOut(k);
      const p = curve.getPointAt(Math.min(1, kk)), q = curve.getPointAt(Math.min(1, kk + 0.08)); const look = k < 0.2 ? [0, 3, 2] : [q.x, q.y - 0.3, q.z + (k > 0.6 ? 6 : 0)];
      if (k < 0.2) { const lk = k / 0.2; return { pos: p.toArray(), look: [lerp(0, q.x, lk), lerp(3, q.y, lk), lerp(1, q.z, lk)] }; }
      return { pos: p.toArray(), look }; }, 55); }
  // S11-S12 from the north: sun sweeps, house turns, sun sweeps again
  dir.add({ t0: T0(11), from: { pos: [30, 20, -78], look: [0, 12, 0] }, to: { pos: [-22, 24, -70], look: [0, 12, 0] }, push: 0.08, drift: 0 });
  // S13 Gus gag (camera in villa-local coordinates; villa is turned 45 deg by now)
  dir.follow(T0(13), (t, u) => {
    const sp = clamp((t - wSpots + 0.3) / 1.2), k = ease.inOut(sp);
    const m = Math.min(1, u * 1.6);
    const p = [lerp(-1.6, 0.4, m) + (-2.4) * k, 1.7 + 1.1 * k, GZ + 3.6 + 1.1 * k];
    const lk = [lerp(-0.8, 0.9, m) + 10 * k, 0.3 + 1.8 * k, GZ - 0.2 - 13.5 * k];
    return { pos: L2W(...p), look: L2W(...lk) }; }, 50);
  // S14 inside the front porch, sliding between the columns, looking out
  dir.follow(T0(14), (t, u) => { const x = lerp(-6.3, 6.3, u); const far = prog(t, wFar - 0.5, 1.0);
    return { pos: L2W(x, 4.8, B + 2.6), look: L2W(x + 3, lerp(-4, 4, far), lerp(B + 26, B + 120, far)) }; }, 55);
  // S15 golden: crane up the drum to the low dome
  dir.follow(T0(15), (t, u) => { const k = ease.inOut(u); const a = 0.15 + 0.5 * u;
    return { pos: L2W(Math.sin(a) * lerp(21, 17, k), lerp(15, 27, k), Math.cos(a) * lerp(21, 17, k) + 3), look: L2W(0, lerp(16, 21, k), 0) }; }, 52);
  // S16 wide orbit: lookalikes pop on distant hills
  dir.add({ t0: T0(16), orbit: { center: [0, -10, -60], radius: 300, radius2: 250, height: 130, height2: 105, a0: -0.45, a1: 0.25, lookY: -20 }, push: 0, drift: 0, fov: 55 });
  // S17 hero orbit
  dir.add({ t0: T0(17), orbit: { center: [0, 4, 0], radius: 105, radius2: 82, height: 34, height2: 22, a0: 0.25, a1: 1.05, lookY: 8 }, push: 0, drift: 0 });
  // S18 ending: low beside Gus at the stair foot, sliding alongside him
  dir.follow(T0(18), (t, u) => { const a = lerp(0.55, -0.45, u), r = lerp(5.65, 5.4, u), fl = 0.12 * (1 - Math.cos((t - T0(18)) * 4.4)) / 2;
    return { pos: L2W(EP.x + Math.sin(a) * r, 1.45 + fl, EP.z + Math.cos(a) * r), look: L2W(EP.x, 1.85 + fl, EP.z - 0.6) }; });
  dir.punch([wViews, w1567, wPorch2, wWood, wTwo, wThird, wFourth, wAll4, wSix, wMeet, wRound, wThrough, wShadow, w45, wThree, wFar, wLow, wCopied, T0(17) + 0.2].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (const h of hudList) sfx.push({ t: h[1], type: 'pop' });
  sfx.push({ t: T0(2), type: 'thud' }, { t: wBack4, type: 'thud' }, { t: wThird - 0.6, type: 'thud' }, { t: wFourth, type: 'thud' }, { t: T0(9) + 0.6, type: 'thud' }, { t: wTurn + 1.4, type: 'ding' }, { t: wThree, type: 'pop' }, { t: wLow + 0.6, type: 'thud' }, { t: T0(18) + 0.35, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera sanity + ending metrics (stderr) ----------------
  {
    const bad = [], box = new THREE.Box3();
    const vis = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    for (let t = 0.05; t < END; t += 0.1) {
      updaters.forEach(f => f(t)); scene.updateMatrixWorld(true); const c = camera.position; let why = '';
      if (c.y < hillY(c.x, c.z) + 0.4) why = 'ground';
      for (const m of solids) { if (!vis(m)) continue; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const lc = m.worldToLocal(c.clone()); const ms = new THREE.Vector3().setFromMatrixScale(m.matrixWorld); box.copy(m.geometry.boundingBox); box.min.x -= 0.25 / ms.x; box.max.x += 0.25 / ms.x; box.min.y -= 0.25 / ms.y; box.max.y += 0.25 / ms.y; box.min.z -= 0.25 / ms.z; box.max.z += 0.25 / ms.z; if (box.containsPoint(lc)) { why = 'solid#' + solids.indexOf(m); break; } }
      for (const m of rimTrees) { const d = Math.hypot(c.x - m.position.x, c.z - m.position.z); if (d < 2 && c.y < m.position.y + m.scale.y / 2) why = 'tree'; }
      if (why) bad.push(`${t.toFixed(1)}:${why}`);
    }
    if (bad.length) console.error('rotonda: camera inside geometry at ' + bad.join(' '));
    const body0 = gusF.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.5);
    for (const t of [T0(18) + 0.6, T0(18) + 2, END - 0.05]) {
      updaters.forEach(f => f(t)); const f0 = camera.fov; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f0 / 2)) / camera.aspect)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); villa.updateMatrixWorld(true);
      const pts = [], pa = body0.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(pa, i).applyMatrix4(body0.matrixWorld).project(camera));
      const xs = pts.map(p => p.x);
      const feet = gusF.children.filter(ch => ch.isMesh && ch.geometry.type === 'CylinderGeometry').map(l => new THREE.Vector3(0, -0.15, 0).applyMatrix4(l.matrixWorld).project(camera));
      const bc = body0.getWorldPosition(new THREE.Vector3()).project(camera);
      const head = gusF.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.27); const hp = head.getWorldPosition(new THREE.Vector3()); hp.y += 0.27; const ht = hp.project(camera);
      const bub = bubNext.position.clone().project(camera);
      camera.fov = f0; camera.updateProjectionMatrix();
      console.error(`rotonda ending t=${t.toFixed(2)}: bodyWidth=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyCentreY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTop=${((1 - ht.y) / 2 * 100).toFixed(1)}% feetY=${((1 - Math.min(...feet.map(p => p.y))) / 2 * 100).toFixed(1)}% bubbleAnchor=(${((bub.x + 1) / 2 * 100).toFixed(0)}%,${((1 - bub.y) / 2 * 100).toFixed(0)}%)`);
    }
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
