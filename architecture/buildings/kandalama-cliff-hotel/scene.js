// Kandalama Cliff Hotel — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): the cliff runs along x (curving gently, z = zc(x)); the reservoir lies to +z; the ancient rock is
// across the water at RK. The hotel is a thin bar (depth 15) pressed against the cliff, x in [-HALF, HALF].
import { HALF, SITE, FH, NF, BH, LIFT, GX, RK, TP1, zc, groundH, gullyK, along, instBoxes, instGeo, withFollow, hudPlace, aimAt, lineRod, setLine, waterTexture, towerTexture, deer, elephant, bird } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const DEBUG_GUS = false;
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0;
  const END = timing.duration;
  const D = i => (S[i + 1] ? S[i + 1].t0 : END) - T0(i);
  const LAST = S.length - 1, TITLE = S.length - 2;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4, nth = 0) => { const ws = W.filter(x => x.s >= T0(i) - 0.05 && x.s < (S[i + 1] ? S[i + 1].t0 : END) && re.test(x.w)); return ws[nth] ? ws[nth].s : T0(i) + d; };
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const sidx = t => { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 1e-6) k = i; return k; };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  let curSi = 0;

  // ---------------- key word times ----------------
  const wFort = wAt(/fortress/i, 0, 2.2), wView = wAt(/view/i, 0, 4.0);
  const wTower = wAt(/tower/i, 1, 1.8), wFoot = wAt(/foot/i, 1, 2.4);
  const wPhoto = wAt(/photo/i, 2, 1.4), wHotel2 = wAt(/hotel/i, 2, 2.6);
  const wMove = wAt(/move/i, 3, 0.8), wEleven = wAt(/eleven/i, 3, 1.2), wCliff = wAt(/cliff/i, 3, 2.8), wRes = wAt(/reservoir/i, 3, 3.6);
  const wPokes = wAt(/pokes/i, 4, 1.4), wLight = wAt(/lighthouse/i, 4, 2.8);
  const wTwist = wAt(/twist/i, 5, 0.5), wTip = wAt(/tip/i, 5, 1.2), wStretch = wAt(/stretch/i, 5, 2.4);
  const wKm = wAt(/kilometre|kilometer/i, 6, 1.0), wThin = wAt(/thin/i, 6, 2.2), wPressed = wAt(/pressed/i, 6, 2.6);
  const wLumpy = wAt(/lumpy/i, 7, 1.4), wBoulders = wAt(/boulders/i, 7, 2.4);
  const wKeep = wAt(/keep/i, 8, 0.9), wBulges = wAt(/bulges/i, 8, 2.0), wHold = wAt(/hold/i, 8, 3.4);
  const wRain = wAt(/rain/i, 9, 0.4), wAnimals = wAt(/animals/i, 9, 1.8), wWater9 = wAt(/water/i, 9, 3.0);
  const wLift = wAt(/lift/i, 10, 0.5), wColumns = wAt(/columns/i, 10, 1.4), wWild = wAt(/wildlife/i, 10, 2.6), wUnder = wAt(/underneath/i, 10, 3.4);
  const wFun = wAt(/fun/i, 11, 0.4), wFlat = wAt(/flat/i, 11, 1.4), wFrames = wAt(/frames/i, 11, 2.6), wTrellis = wAt(/trellises/i, 11, 3.4);
  const wVines = wAt(/vines/i, 12, 0.3), wGreen = wAt(/green/i, 12, 2.8);
  const wPot = wAt(/potted/i, 13, 1.0), wRoof = wAt(/roof/i, 13, 2.0), wSteps = wAt(/steps/i, 13, 2.6), wAdmire = wAt(/admire/i, 13, 3.3), wSwallow = wAt(/swallow/i, 13, 4.3);
  const wOpen = wAt(/open/i, 14, 1.0), wBreeze = wAt(/breezes/i, 14, 1.9), wShade = wAt(/shade/i, 14, 3.8);
  const w1994 = wAt(/nineteen/i, 15, 1.8), wRooms = wAt(/hundred/i, 15, 3.0), wBarely = wAt(/barely/i, 15, 4.6);
  const wAcross = wAt(/across/i, 16, 0.5), wDisap = wAt(/disappears/i, 16, 2.0);

  // ---------------- materials ----------------
  const wTex = waterTexture(); wTex.repeat.set(90, 13.5);
  const waterMat = new THREE.MeshStandardMaterial({ map: wTex, color: 0xffffff, roughness: 0.3, metalness: 0.05 });
  const concrete = kit.mat(0xd8d2c6), concreteDark = kit.mat(0xb9b2a5), cream = kit.mat(0xeee6d6), glass = kit.mat(0x3e5560, { roughness: 0.3, metalness: 0.2 });
  const rockMat = kit.mat(0x8c8174, { flatShading: true }), rockMat2 = kit.mat(0x7a7064);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true });
  const r = rng(17);

  // ---------------- terrain ----------------
  const TX0 = -1500, TX1 = 1500, TZ0 = -700, TZ1 = 1950;
  const tGeo = new THREE.PlaneGeometry(TX1 - TX0, TZ1 - TZ0, 240, 212);
  tGeo.rotateX(-Math.PI / 2); tGeo.translate((TX0 + TX1) / 2, 0, (TZ0 + TZ1) / 2);
  { const pos = tGeo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = groundH(x, z), d = z - zc(x); pos.setY(i, h);
      if (h < 0.8 && d > 0) c.set(0xcdb98e); else if (d < -10 && d > -22 && gullyK(x) < 0.5) c.set(0x8a7e70); else if (Math.abs(d) < 11) c.set(0xa59a7e); else c.set(r() < 0.5 ? 0x5f8f45 : 0x6d9b4c);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    tGeo.setAttribute('color', new THREE.BufferAttribute(col, 3)); tGeo.computeVertexNormals(); }
  const terrain = new THREE.Mesh(tGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
  terrain.receiveShadow = true; scene.add(terrain);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(6000, 900), waterMat);
  water.rotation.x = -Math.PI / 2; water.position.set(0, 0, 400); water.receiveShadow = true; scene.add(water);
  // far ground beyond the terrain patch
  const far = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), kit.mat(0x5f8f45)); far.rotation.x = -Math.PI / 2; far.position.y = -0.2; scene.add(far);
  far.material.polygonOffset = true; far.material.polygonOffsetFactor = 2;

  // cliff face strip (covers the steep step), outside the gully
  { const xs = [], rows = [[-10, 0], [-12.5, 0.35], [-15, 0.7], [-17.5, 0.92], [-20, 1]];
    for (let x = TX0; x <= TX1; x += 6) xs.push(x);
    const pos = [], idx = [];
    xs.forEach((x, i) => rows.forEach(([d, k], j) => {
      const top = groundH(x, zc(x) - 21), y = SITE + (top - SITE) * k + (j > 0 && j < 4 ? Math.sin(x * 0.7 + j) * 1.2 : 0);
      const dd = d + (j > 0 && j < 4 ? Math.sin(x * 0.37 + j * 2) * 1.4 : 0);
      const a = along(x, dd); pos.push(a.p.x, y, a.p.z);
      if (i > 0 && j > 0) { const A = (i - 1) * 5 + j - 1, B = i * 5 + j - 1; idx.push(A, B, A + 1, B, B + 1, A + 1); }
    }));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, rockMat); m.receiveShadow = true; m.castShadow = true; scene.add(m);
    // hide it in the gully (the ramp replaces the cliff there)
    const gp = g.attributes.position; for (let i = 0; i < gp.count; i++) { const x = gp.getX(i); if (gullyK(x) > 0.35) gp.setY(i, groundH(x, gp.getZ(i)) - 0.3); } gp.needsUpdate = true; g.computeVertexNormals(); }
  // boulders along the cliff face
  const icoGeo = new THREE.IcosahedronGeometry(1, 1);
  const bould = [];
  for (let x = -900; x < 900; x += 5 + r() * 9) {
    if (gullyK(x) > 0.3) continue;
    const s = 3 + r() * 6, a = along(x, -13 - r() * 6, 0); a.p.y = groundH(a.p.x, a.p.z) * 0.5 + SITE * 0.5 + r() * 20;
    bould.push({ p: [a.p.x, a.p.y, a.p.z], s: [s * (1 + r() * 0.6), s * (0.7 + r() * 0.5), s], ry: r() * 6, c: r() < 0.5 ? 0x8c8174 : 0x9a8e7f });
  }
  instGeo(scene, icoGeo, kit.mat(0xffffff, { flatShading: true }), bould);
  // big boulders that end up inside the back corridors
  const rockGeo = new THREE.IcosahedronGeometry(1, 2); { const p = rockGeo.attributes.position, rq = rng(11); for (let i = 0; i < p.count; i++) { const f = 0.85 + 0.3 * Math.abs(Math.sin(p.getX(i) * 5.1 + p.getY(i) * 3.7 + p.getZ(i) * 4.3)); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } rockGeo.computeVertexNormals(); }
  const BIG = [-210, -60, 150, 330];
  const bigRocks = BIG.map((x, k) => { const a = along(x, -7.4, SITE + 6 + (k % 2) * 4); const m = new THREE.Mesh(rockGeo, kit.mat(0x8b5e46, { flatShading: true, unique: true, emissive: 0xff3b2b, emissiveIntensity: 0 })); m.position.copy(a.p); m.scale.set(8, 8, 5.2); m.rotation.y = k * 1.3; m.castShadow = m.receiveShadow = true; scene.add(m); return { m, x }; });

  // ---------------- jungle ----------------
  const canopyGeo = new THREE.IcosahedronGeometry(1, 0);
  const greens = [0x4f7f3a, 0x5d8f40, 0x6a9a48, 0x3f6e34, 0x7aa350, 0x557f3c];
  const nearT = [], farT = [];
  const rockR = (x, z) => Math.hypot((x - RK[0]) / 140, (z - RK[2]) / 115);
  const addTree = (list, x, z, rmin, rmax) => {
    const h = groundH(x, z); if (h < 0.9) return;
    const rr = rmin + r() * (rmax - rmin);
    list.push({ p: [x, h + 3 + rr * 0.6 + r() * 4, z], s: [rr, rr * (0.65 + r() * 0.3), rr], ry: r() * 6, c: greens[(r() * greens.length) | 0] });
  };
  // around the rock (hook)
  for (let x = -60; x < 760; x += 9) for (let z = 820; z < 1950; z += 9) {
    const xx = x + (r() - 0.5) * 7, zz = z + (r() - 0.5) * 7;
    if (rockR(xx, zz) < 1.08) continue;
    if (Math.hypot(xx - TP1[0], zz - TP1[2]) < 50 || (Math.abs(xx - TP1[0]) < 40 && zz > TP1[2] && zz < TP1[2] + 110)) continue;            // clearing for the tower + tourists
    if (Math.abs(xx - TP1[0] - 15) < 6 && zz > TP1[2] && zz < TP1[2] + 140) continue;
    addTree(farT, xx, zz, 3.5, 6.5);
  }
  // ridge top and slope near the hotel (cast shadows)
  for (let x = -720; x < 720; x += 8) for (let d = -420; d < 64; d += 8) {
    if (d > -22 && d < 16) continue;
    const xx = x + (r() - 0.5) * 6, dd = d + (r() - 0.5) * 6;
    if (gullyK(xx) > 0.55 && dd < 70) continue;
    if (dd > 16 && r() < 0.35) continue;
    addTree(nearT, xx, zc(xx) + dd, dd > 0 ? 2.6 : 3.4, dd > 0 ? 4.8 : 6.2);
  }
  // sparse everywhere else
  for (let x = TX0; x < TX1; x += 26) for (let z = TZ0; z < TZ1; z += 26) {
    const xx = x + (r() - 0.5) * 20, zz = z + (r() - 0.5) * 20, d = zz - zc(xx);
    if (xx > -720 && xx < 720 && d > -430 && d < 70) continue;
    if (xx > -70 && xx < 770 && zz > 810) continue;
    addTree(farT, xx, zz, 5, 9);
  }
  // far shore band (seen from the hotel)
  for (let x = -1400; x < 1400; x += 13) for (let d = 795; d < 860; d += 13) { const xx = x + (r() - 0.5) * 9; addTree(farT, xx, zc(xx) + d + (r() - 0.5) * 9, 4, 7); }
  instGeo(scene, canopyGeo, leafMat, nearT, true);
  instGeo(scene, canopyGeo, leafMat, farT, false);

  // ---------------- the ancient rock ----------------
  { const g = new THREE.CylinderGeometry(118, 140, 175, 11, 4);
    const p = g.attributes.position, rq = rng(5);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (Math.abs(y) < 87) { p.setX(i, p.getX(i) * (0.92 + rq() * 0.16)); p.setZ(i, p.getZ(i) * (0.92 + rq() * 0.16)); } }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, kit.mat(0xa0634a, { flatShading: true })); m.scale.set(1, 1, 0.82); m.position.set(RK[0], 87, RK[2]); m.castShadow = m.receiveShadow = true; scene.add(m);
    // flat top: ruined brick walls + green
    const top = new THREE.Mesh(new THREE.CylinderGeometry(116, 116, 2, 11), kit.mat(0x7d9a4e, { flatShading: true })); top.scale.set(1, 1, 0.82); top.position.set(RK[0], 175.5, RK[2]); scene.add(top);
    const walls = [];
    for (let k = 0; k < 40; k++) { const a = r() * 6.28, q = Math.sqrt(r()) * 90; walls.push({ p: [RK[0] + Math.cos(a) * q, 177.5, RK[2] + Math.sin(a) * q * 0.8], s: [8 + r() * 16, 2 + r() * 2.5, 1.2], ry: r() * 3, c: 0xb9805e }); }
    instBoxes(scene, kit.mat(0xffffff), walls);
    // water gardens at the foot (rectangular pools on the far side from the camera approach)
    for (let k = 0; k < 4; k++) { kit.box(scene, [70, 0.6, 26], 0xc9b48a, [RK[0] - 60 + (k % 2) * 90, 0.3, RK[2] - 210 - (k >> 1) * 40]); const pl = kit.box(scene, [62, 0.3, 18], 0x5fa8c4, [RK[0] - 60 + (k % 2) * 90, 0.75, RK[2] - 210 - (k >> 1) * 40]); pl.receiveShadow = true; }
    // boulders at the base
    const bb = []; for (let k = 0; k < 40; k++) { const a = r() * 6.28; bb.push({ p: [RK[0] + Math.cos(a) * 150, 4, RK[2] + Math.sin(a) * 125], s: [8 + r() * 10, 6 + r() * 8, 8 + r() * 10], ry: r() * 6, c: 0x9a6a52 }); }
    instGeo(scene, icoGeo, kit.mat(0xffffff, { flatShading: true }), bb);
  }
  // tourists + path at the foot (S2)
  const tourists = [];
  for (let k = 0; k < 9; k++) { const p = kit.person(scene, [TP1[0] - 22 + k * 4.5 + (r() - 0.5), 0.6, TP1[2] + 62 + (k % 3) * 2.5]); tourists.push(p); }
  for (let k = 0; k < 14; k++) { const p = kit.person(scene, [TP1[0] - 30 + r() * 60, 0.6, TP1[2] + 70 + r() * 14]); p.userData.walker = { x0: p.position.x, v: (k % 2 ? 1 : -1) * (1.2 + r()) }; tourists.push(p); }
  const phones = tourists.slice(0, 9).map(p => { const m = kit.box(scene, [0.12, 0.2, 0.03], 0x222222, [p.position.x, 1.95, p.position.z - 0.35]); return m; });
  kit.box(scene, [6, 0.1, 140], 0xd2c29e, [TP1[0] + 15, 0.62, TP1[2] + 70]);
  // birds over the canopy for the hook
  const birds = [];
  for (let k = 0; k < 24; k++) { const b = bird(kit, scene, 1.8); const x = 185 + r() * 60, z = 1880 - k * 24 - r() * 10; b.position.set(x, groundH(x, z) + 12 + r() * 4, z); birds.push({ b, p0: b.position.clone(), t0: (1930 - z) / 130 - 0.6, ph: r() * 6 }); }

  // ---------------- the naive tower ----------------
  const towerG = new THREE.Group(); scene.add(towerG);           // pivot at base, +x edge
  const tTex = towerTexture(); tTex.repeat.set(3, 9);
  const tMat = new THREE.MeshStandardMaterial({ map: tTex, color: 0xffffff, roughness: 0.4, metalness: 0.1 });
  const tMesh = new THREE.Mesh(new THREE.BoxGeometry(22, 90, 18), tMat); tMesh.position.set(-11, 45, 0); tMesh.castShadow = tMesh.receiveShadow = true; towerG.add(tMesh);
  const tCrown = kit.box(towerG, [23, 3, 19], 0xe8ecef, [-11, 90, 0]);
  const dust = []; for (let k = 0; k < 26; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), kit.mat(0xd9ccb0, { unique: true, transparent: true, opacity: 0.7 })); m.visible = false; scene.add(m); dust.push({ m, a: k / 26 * 6.283, v: 4 + r() * 6 }); }
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xff3b2b, transparent: true, opacity: 0.8, depthTest: false });
  const redRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 8, 40), ringMat); redRing.visible = false; redRing.renderOrder = 9; scene.add(redRing);

  // ---------------- the hotel ----------------
  const hotel = new THREE.Group(); scene.add(hotel);
  const BAY = 6, bays = [];
  for (let x = -HALF; x < HALF - 0.1; x += BAY) bays.push(x + BAY / 2);
  const L = { doors: [], slabs: [], cols: [], glassP: [], walls: [], rails: [], back: [], paraF: [], stilts: [], lit: [] };
  const put = (list, x, v, y, s, extra = {}) => { const a = along(x, v, y); list.push({ p: [a.p.x, y, a.p.z], s, ry: a.ry, ...extra }); };
  bays.forEach((x, i) => {
    for (let f = 0; f <= NF; f++) put(L.slabs, x, 0, f * FH, [BAY + 0.05, f === NF ? 0.7 : 0.45, 15]);
    for (const v of [7.2, -7.2]) put(L.cols, x - BAY / 2, v, BH / 2, [0.6, BH, 0.6]);
    for (let f = 0; f < NF; f++) {
      const y = f * FH + FH / 2;
      put(L.glassP, x - 0.9, 3.6, y, [3.6, FH - 0.5, 0.18]);
      put(L.walls, x + 2.05, 3.6, y, [1.9, FH - 0.5, 0.3]);
      put(L.rails, x, 7.1, f * FH + 1.2, [BAY, 0.12, 0.12]);
      put(L.rails, x, -7.1, f * FH + 1.2, [BAY, 0.12, 0.12]);
      put(L.back, x, -3.2, y, [BAY, FH - 0.5, 0.3]);
      put(L.doors, x - 1.2, -3.4, f * FH + 0.22 + 1.1, [1.1, 2.2, 0.12]);
      put(L.doors, x + 1.6, -3.4, f * FH + 0.22 + 1.5, [1.4, 0.9, 0.12], { c: 0x6f8a92 });
      put(L.lit, x - 0.9, 8.1, y - 0.3, [1.7, 1.0, 0.08], { k: r() });
    }
    for (const v of [7.35, -7.35]) put(L.paraF, x, v, BH + 0.8, [BAY + 0.05, 1.0, 0.3]);
    for (const v of [5, -5]) put(L.stilts, x, v, -LIFT / 2, [0.9, LIFT, 0.9]);
  });
  const tileTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#e2dccf'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#a89f8e'; g.lineWidth = 3; for (let i = 0; i <= 128; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
  instBoxes(hotel, new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.85 }), L.slabs); instBoxes(hotel, concreteDark, L.cols); instBoxes(hotel, glass, L.glassP); instBoxes(hotel, cream, L.walls);
  instBoxes(hotel, concreteDark, L.rails, false); instBoxes(hotel, cream, L.back); instBoxes(hotel, kit.mat(0xffffff), L.doors.map(o => ({ ...o, c: o.c ?? 0x7a5236 })), false); instBoxes(hotel, concrete, L.paraF);
  const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  instGeo(hotel, cylGeo, concreteDark, L.stilts);
  L.lit.sort((a, b) => a.k - b.k);
  const litMesh = instBoxes(hotel, new THREE.MeshBasicMaterial({ color: 0xffb53a }), L.lit, false); litMesh.count = 0;
  const XG = -90, XF = 140;                                     // Gus gag spot / final spot (keep roof clear there)
  // roof planters (S11) and corridor people
  const planters = []; bays.forEach(x => { for (const v of [6.4, -6.4]) { if (v > 0 && Math.abs(x - XF) < 10) continue; put(planters, x, v, BH + 0.65, [BAY - 0.4, 0.8, 1.2], { c: 0x9a6b4a }); } });
  const planterMesh = instBoxes(hotel, kit.mat(0xffffff), planters); planterMesh.visible = false;

  // vines: leaf blobs + hanging strands, each with a growth threshold g
  const vines = [], strands = [];
  bays.forEach(x => {
    const ux = (x + HALF) / (2 * HALF);
    for (let f = 0; f <= NF; f++) {
      const n = f === NF ? 3 : 2;
      for (let k = 0; k < n; k++) {
        const xx = x + (r() - 0.5) * BAY, y = f * FH + (r() - 0.3) * 1.2, v = 7.4 + r() * 0.5, s = 0.8 + r() * 0.9;
        if (f >= NF - 1 && Math.abs(xx - XF) < 9) continue;
        const g = 0.04 + 0.62 * (1 - y / BH) * 0.7 + 0.35 * Math.abs(ux - 0.45) + r() * 0.12;
        const a = along(xx, v, y); vines.push({ p: [a.p.x, y, a.p.z], s: [s * 1.3, s, s], ry: r() * 6, c: greens[(r() * greens.length) | 0], g });
      }
      if (f < NF) { const xx = x + (r() - 0.5) * BAY, len = 1.2 + r() * 2.4, a = along(xx, 7.5, f * FH + FH - len / 2); strands.push({ p: [a.p.x, f * FH + FH - len / 2 + 0.2, a.p.z], s: [0.35, len, 0.35], ry: a.ry, c: greens[(r() * 6) | 0], g: 0.15 + 0.5 * (1 - f / NF) + 0.3 * Math.abs(ux - 0.45) + r() * 0.1 }); }
    }
    // roof: along both parapets, plus some patches (not near the Gus spots)
    for (let k = 0; k < 4; k++) {
      const xx = x + (r() - 0.5) * BAY, v = (k % 2 ? -1 : 1) * (5.6 + r() * 1.8);
      if (Math.abs(xx - XG) < 9 || (Math.abs(xx - XF) < 7 && v > 0)) continue;
      const s = 0.9 + r() * 0.9, a = along(xx, v, BH + 1.2);
      vines.push({ p: [a.p.x, BH + 1.1, a.p.z], s: [s * 1.3, s * 0.8, s], ry: r() * 6, c: greens[(r() * 6) | 0], g: 0.02 + 0.2 * Math.abs(ux - 0.45) + r() * 0.1 });
    }
    // back (corridor side) columns
    if (r() < 0.7) { const a = along(x - BAY / 2, -7.4, 4 + r() * 12); vines.push({ p: [a.p.x, a.p.y, a.p.z], s: [1.3, 2.4, 1.1], ry: r() * 6, c: greens[(r() * 6) | 0], g: 0.35 + r() * 0.4 }); }
  });
  const vineMesh = instGeo(hotel, canopyGeo, leafMat, vines, false);
  const strandMesh = instBoxes(hotel, kit.mat(0xffffff), strands, false);
  const _o = new THREE.Object3D();
  let lastG = -1;
  const setVines = G => {
    if (Math.abs(G - lastG) < 1e-4) return; lastG = G;
    for (const [mesh, list, sh] of [[vineMesh, vines, 0], [strandMesh, strands, 1]]) {
      list.forEach((o, i) => {
        const k = clamp((G - o.g) * 7);
        _o.position.set(...o.p); _o.rotation.set(0, o.ry, 0);
        if (sh) { _o.scale.set(o.s[0] * (k > 0 ? 1 : 0.001), Math.max(0.001, o.s[1] * k), o.s[2] * (k > 0 ? 1 : 0.001)); _o.position.y = o.p[1] + o.s[1] / 2 * (1 - k); }
        else _o.scale.set(...o.s.map(v => Math.max(0.001, v * ease.out(k))));
        _o.updateMatrix(); mesh.setMatrixAt(i, _o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
    vineMesh.visible = strandMesh.visible = G > 0.001;
  };
  // sprouts on the planters (S11)
  const sprouts = []; bays.forEach(x => { for (const v of [6.4, -6.4]) for (let k = 0; k < 2; k++) { const xx = x + (r() - 0.5) * 4.5; if (Math.abs(xx - XG) < 8 || (v > 0 && Math.abs(xx - XF) < 10)) continue; const a = along(xx, v, BH + 1.05); sprouts.push({ p: [a.p.x, BH + 1.05, a.p.z], s: [0.35, 1.2, 0.35], c: greens[(r() * 6) | 0], k: r() }); } });
  const sproutGeo = new THREE.ConeGeometry(1, 1, 5); sproutGeo.translate(0, 0.5, 0);
  const sproutMesh = instGeo(hotel, sproutGeo, leafMat, sprouts, false); sproutMesh.visible = false;
  const setSprouts = k => { sprouts.forEach((o, i) => { const q = clamp((k - o.k * 0.6) * 3); _o.position.set(...o.p); _o.rotation.set(0, 0, 0); _o.scale.set(o.s[0], Math.max(0.001, o.s[1] * ease.back(q)), o.s[2]); _o.updateMatrix(); sproutMesh.setMatrixAt(i, _o.matrix); }); sproutMesh.instanceMatrix.needsUpdate = true; };

  // corridor people (S8, S14) — walk along the back corridor of floor 2 and 4
  const walkers = [];
  for (let k = 0; k < 8; k++) { const p = kit.person(hotel, [0, 0, 0]); walkers.push({ p, f: k < 4 ? 1 : 4, x0: k < 4 ? -16 - k * 8 : -150 - (k - 4) * 9, v: k < 4 ? (k % 2 ? 0.6 : -0.6) : (k % 2 ? 1.1 : -1.0) }); }
  // swaying vine strands in the corridor (S14), and breeze streaks
  const swing = [];
  for (let k = 0; k < 30; k++) { const x = -200 + k * 2.6, a = along(x, -7.2, 4 * FH + FH - 0.2); const piv = new THREE.Group(); piv.position.set(a.p.x, a.p.y, a.p.z); piv.rotation.y = a.ry; hotel.add(piv); const len = 1.2 + r() * 1.6; kit.box(piv, [0.25, len, 0.25], greens[k % 6], [0, -len, 0]); kit.box(piv, [0.7, 0.5, 0.4], greens[(k + 2) % 6], [0, -len - 0.2, 0]); piv.visible = false; swing.push({ piv, ph: r() * 6 }); }
  const streaks = [];
  for (let k = 0; k < 60; k++) { const m = kit.box(scene, [3.5, 0.06, 0.06], 0xffffff, [0, 0, 0], { unique: true, transparent: true, opacity: 0.75 }); m.castShadow = false; m.visible = false; streaks.push({ m, ph: r(), y: r(), v: r() }); }

  // ---------------- stream, rain, animals (S9-S10) ----------------
  const sTex = waterTexture(9); sTex.repeat.set(1, 12);
  const streamMat = new THREE.MeshStandardMaterial({ map: sTex, color: 0xbfe6ff, roughness: 0.25, transparent: true, opacity: 0.92 });
  const streamStrip = (d0, d1) => {
    const pos = [], idx = []; let n = 0;
    for (let d = d0; d <= d1 + 1e-6; d += 2) {
      const x = GX + Math.sin(d * 0.08) * 2.5, z = zc(x) + d, y = Math.max(groundH(x, z), -0.2) + 0.25, w = 1.6 + (d > 12 ? (d - 12) * 0.04 : 0);
      pos.push(x - w, y, z, x + w, y, z); if (n > 0) { const A = (n - 1) * 2; idx.push(A, A + 2, A + 1, A + 1, A + 2, A + 3); } n++;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const uv = []; for (let i = 0; i < n; i++) uv.push(0, i / 10, 1, i / 10); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, streamMat); m.receiveShadow = true; scene.add(m); return m;
  };
  const streamUp = streamStrip(-110, -9), streamLo = streamStrip(-9, 70);
  const rain = [];
  for (let k = 0; k < 500; k++) rain.push({ p: [0, 0, 0], s: [0.05, 1.6, 0.05] });
  const rainMesh = instBoxes(scene, new THREE.MeshBasicMaterial({ color: 0xdde9f2, transparent: true, opacity: 0.6 }), rain, false); rainMesh.visible = false;
  const rainSeed = rain.map(() => [r(), r(), r()]);
  const splash = []; for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 4), kit.mat(0xe8f6ff)); m.visible = false; scene.add(m); splash.push({ m, ph: r(), a: r() * 6.28 }); }
  const ele = elephant(kit, scene, 0.85), deers = [deer(kit, scene), deer(kit, scene), deer(kit, scene)];
  const animals = [{ g: ele, off: 0, side: -2.6, sp: 1 }, { g: deers[0], off: -2, side: 2.6, sp: 1 }, { g: deers[1], off: -5, side: 0.6, sp: 1 }, { g: deers[2], off: -7, side: 4.2, sp: 1 }];

  // ---------------- Gus + pot ----------------
  const GS = 0.6;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const gusWings = gus.children.filter(o => o.userData.side);
  const foldWings = () => gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
  const unfoldWings = () => gusWings.forEach(w => w.scale.set(1, 1, 1));
  const pot = new THREE.Group(); scene.add(pot); pot.visible = false;
  { const pm = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.4, 12), kit.mat(0xc8653c)); pm.position.y = 0.2; pm.castShadow = true; pot.add(pm);
    kit.box(pot, [0.04, 0.45, 0.04], 0x3f7a2e, [0, 0.4, 0]);
    for (let k = 0; k < 5; k++) { const pe = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), kit.mat(0xe8443a)); pe.position.set(Math.cos(k * 1.256) * 0.11, 0.9, Math.sin(k * 1.256) * 0.11); pot.add(pe); }
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), kit.mat(0xffd24a)); c.position.y = 0.92; pot.add(c); }
  const roofY = () => hotel.position.y + BH + 0.35;
  const GA = along(XG, 0.5, 0);                                 // pot spot on the roof
  const swallow = [];
  for (let k = 0; k < 16; k++) { const m = new THREE.Mesh(canopyGeo, kit.mat(greens[k % 6], { flatShading: true })); m.visible = false; scene.add(m); const a = k / 16 * 6.283; swallow.push({ m, a, h: (k % 4) * 0.3, s: 0.38 + (k % 3) * 0.14 }); }
  const bHey = kit.bubble(scene, 'Hey!', [0, 0, 0], 0.55), bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.42);
  [bHey, bNext].forEach(b => (b.visible = false));
  const GFa = along(XF, 7.35, 0);                               // final: on the front parapet

  // ---------------- dimension line ----------------
  const dimMat = kit.mat(0xffd24a, { unique: true, emissive: 0xffd24a, emissiveIntensity: 0.8 });
  const dimPts = []; for (let x = -HALF; x <= HALF; x += 25) { const a = along(x, 0, 0); dimPts.push(a.p); }
  const dimRods = dimPts.slice(1).map(() => { const m = lineRod(dimMat, 1.4); m.visible = false; scene.add(m); return m; });

  // viewfinder frame (S2): four bars placed in front of the camera
  const vf = []; for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.01), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false })); m.renderOrder = 11; m.visible = false; scene.add(m); vf.push(m); }
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthTest: false })); flash.renderOrder = 12; flash.visible = false; scene.add(flash);

  const fill = new THREE.AmbientLight(0xfff1dc, 0); scene.add(fill);

  // ---------------- HUD labels ----------------
  const hud = [];
  const H = (text, a, b, oy = 0.62, size = 1.0, ox = 0, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], size, opts); s.visible = false; hud.push({ s, a, b, ox, oy }); return s; };
  const GOLD = { color: '#ffd24a' }, RED = { color: '#ffb0a0' }, BLUE = { color: '#bfe8ff' }, GRN = { color: '#c8f5a0' };
  const UP = 1.05, LO = 0.62;
  H('ANCIENT ROCK FORTRESS', wFort - 0.1, wView - 0.1, UP, 0.9, 0, GOLD);
  H("DON'T SPOIL THE VIEW", wView - 0.1, T0(1), LO, 0.95, 0, RED);
  H('SHINY TOWER', wTower - 0.1, T0(2), UP, 1.1);
  H('IN EVERY PHOTO', wHotel2 - 0.3, T0(3), UP, 1.0, 0, RED);
  H('11 KM AWAY', wEleven - 0.1, T0(4), UP, 1.15, 0, GOLD);
  H('CLIFF + RESERVOIR', wRes - 0.3, T0(4), LO, 0.9, 0, BLUE);
  H('LIGHTHOUSE?', wLight - 0.3, T0(5), UP, 1.15, 0, RED);
  H('TIP IT OVER', wTip - 0.1, wStretch - 0.1, UP, 1.1, 0, GOLD);
  H('STRETCH IT', wStretch - 0.1, T0(6), UP, 1.1, 0, GOLD);
  H('≈ 1 KM LONG', wKm - 0.1, T0(7), UP, 1.15, 0, GOLD);
  H('THIN + LOW', wThin - 0.1, T0(7), LO, 1.0);
  H('BOULDERS!', wBoulders - 0.2, T0(8), UP, 1.2, 0, RED);
  H('ROCK STAYS', wKeep - 0.1, T0(9), UP, 1.15, 0, GOLD);
  H('ANIMALS NEED WATER', wAnimals - 0.1, T0(10), UP, 0.9, 0, BLUE);
  H('ON COLUMNS', wColumns - 0.1, T0(11), UP, 1.15, 0, GOLD);
  H('WILDLIFE PASSES', wWild - 0.1, T0(11), LO, 0.95, 0, BLUE);
  H('FLAT ROOFS', wFlat - 0.1, T0(12), UP, 1.1, 0, GOLD);
  H('PLANT TRELLISES', wTrellis - 0.2, T0(12), LO, 0.95, 0, GRN);
  H('GOING GREEN', wVines + 0.3, T0(13), UP, 1.15, 0, GRN);
  H('OPEN CORRIDORS', wOpen - 0.1, T0(15), UP, 1.0, 0, GOLD);
  H('COOL BREEZE', wBreeze - 0.1, T0(15), LO, 1.0, 0, BLUE);
  H('OPENED 1994', w1994 - 0.1, T0(16), UP, 1.1, 0, GOLD);
  H('152 ROOMS', wRooms - 0.1, T0(16), LO, 1.1);
  H('ALMOST INVISIBLE', wDisap - 0.2, T0(TITLE), UP, 1.0, 0, GRN);
  H('KANDALAMA CLIFF HOTEL', T0(TITLE) + 0.4, T0(LAST), UP, 0.82, 0, { color: '#ffffff' });
  H('Sri Lanka · 1994', T0(TITLE) + 0.9, T0(LAST), LO, 0.72, 0, GOLD);

  // ---------------- timeline ----------------
  const _p = new THREE.Vector3();
  const focus = new THREE.Vector3();
  on(t => {
    const si = sidx(t); curSi = si;
    const gold = Math.max(prog(t, T0(TITLE) - 0.3, 1.6), si >= 15 ? 0.25 * prog(t, T0(15), 2) : 0);
    setGolden(gold);
    wTex.offset.set(t * 0.018, t * 0.009);
    sTex.offset.set(0, -t * 0.8);
    // fog + shadow focus per sentence
    const fogFar = { 0: 1500, 1: 1300, 2: 1300, 3: 1900, 4: 1700, 5: 2000, 6: 2200, 16: 2000, 17: 2000 }[si] || 1100;
    scene.fog.far = fogFar; scene.fog.near = fogFar * 0.3;
    const sunOff = V3(120 + 120 * gold, 200 - 140 * gold, 140);
    sun.position.copy(focus).add(sunOff); sun.target.position.copy(focus); sun.target.updateMatrixWorld();

    // birds lift off in the hook
    birds.forEach(o => { o.b.visible = si === 0; const f = t - o.t0; o.b.userData.flap(t + o.ph); o.b.position.set(o.p0.x + Math.max(0, f) * 3, o.p0.y + Math.max(0, f) * Math.max(0, f) * 3 + Math.max(0, f) * 2, o.p0.z - Math.max(0, f) * 9); o.b.rotation.set(0, Math.PI / 2, 0.2); });

    // tower
    const towerOn = si >= 1 && si <= 5;
    towerG.visible = towerOn;
    tourists.forEach((p, k) => { p.visible = si <= 2; const w = p.userData.walker; if (w) { p.position.x = w.x0 + w.v * (t - T0(1)); p.rotation.y = w.v > 0 ? 0 : Math.PI; p.position.y = 0.6 + Math.abs(Math.sin(t * 7 + k)) * 0.08; } else p.rotation.y = Math.sin(t * 1.3 + k) * 0.2; });
    phones.forEach((m, k) => { m.visible = si === 2; m.position.y = 1.95 + Math.sin(t * 3 + k) * 0.03; });
    if (towerOn) {
      towerG.rotation.set(0, 0, 0); towerG.scale.set(1, 1, 1); tMesh.position.set(-11, 45, 0);
      if (si <= 2) {
        const k = si === 1 ? prog(t, wTower - 0.45, 0.5, ease.back) : 1;
        towerG.position.set(TP1[0] + 11, TP1[1], TP1[2]); towerG.scale.set(1, Math.max(0.01, k), 1);
      } else if (si === 3) {
        const k = prog(t, wMove - 0.2, Math.max(1.2, wCliff + 0.6 - wMove), ease.inOut);
        const A = V3(TP1[0] + 11, TP1[1], TP1[2]), B = along(0, 0, SITE).p; B.x += 11;
        towerG.position.copy(A.clone().lerp(B, k)); towerG.position.y += Math.sin(k * Math.PI) * 130;
        towerG.rotation.z = Math.sin(k * Math.PI) * 0.12; towerG.rotation.x = -Math.sin(k * Math.PI) * 0.1;
      } else {
        const B = along(0, 0, SITE).p; towerG.position.set(B.x + 11, SITE, B.z);
        if (si === 5) {
          const tip = prog(t, wTip - 0.2, 1.0, ease.in), st = prog(t, wStretch - 0.1, 1.3, ease.inOut);
          towerG.rotation.z = -Math.PI / 2 * tip;
          const sx = lerp(1, 18 / 22, st), sz = lerp(1, 15 / 18, st), sy = lerp(1, 2 * HALF / 90, st);
          tMesh.scale.set(sx, sy, sz); tMesh.position.set(-11 * sx, 45 * sy, 0); tCrown.visible = st < 0.05;
          towerG.position.x = lerp(B.x + 11, -HALF, st);
        } else { tMesh.scale.set(1, 1, 1); tCrown.visible = true; }
      }
      if (si !== 5) tCrown.visible = true;
    }
    // dust when the tower slams / lands / tips
    const dT = si === 1 ? wTower - 0.0 : si === 3 ? wMove - 0.2 + Math.max(1.2, wCliff + 0.6 - wMove) : si === 5 ? wTip + 0.8 : -9;
    dust.forEach((o, k) => { const f = t - dT; o.m.visible = f > 0 && f < 1.6 && (si === 1 || si === 3 || si === 5); if (o.m.visible) { const c = si === 1 ? V3(TP1[0], TP1[1], TP1[2]) : along(si === 5 ? 45 : 0, 0, SITE).p; const rr = 10 + f * o.v * 4; o.m.position.set(c.x + Math.cos(o.a) * rr * (si === 5 ? 3 : 1), c.y + 1 + f * 2, c.z + Math.sin(o.a) * rr); o.m.scale.setScalar(2 + f * 4); o.m.material.opacity = 0.7 * (1 - f / 1.6); } });
    // red ring (S4: around the tower top)
    redRing.visible = si === 4 && t > wPokes - 0.2;
    if (redRing.visible) { const B = along(0, 0, SITE).p; redRing.position.set(B.x, SITE + 80, B.z); redRing.scale.setScalar(26 + Math.sin(t * 8) * 2); redRing.lookAt(camera.position); }

    // hotel
    const hotelOn = si >= 6;
    hotel.visible = hotelOn;
    const lift = si < 10 ? 0 : si === 10 ? prog(t, wLift - 0.1, 1.4, ease.inOut) : 1;
    hotel.position.y = SITE + LIFT * lift;
    // boulders glow in S7
    bigRocks.forEach((o, k) => { o.m.material.emissiveIntensity = si === 7 && t > wBoulders - 0.4 ? 0.45 + 0.3 * Math.sin(t * 7 + k) : 0; });
    // dimension line (S6)
    const dk = si === 6 ? prog(t, wKm - 0.35, 0.9, ease.out) : 0;
    dimRods.forEach((m, i) => { const a = i / dimRods.length, b = (i + 1) / dimRods.length; m.visible = dk > a; if (m.visible) { const A = dimPts[i].clone().setY(SITE + BH + 9), B = dimPts[i + 1].clone().setY(SITE + BH + 9); const kk = clamp((dk - a) / (b - a)); setLine(m, A, A.clone().lerp(B, kk)); } });
    // planters + sprouts + vines
    planterMesh.visible = si >= 11;
    sproutMesh.visible = si === 11 || si === 12;
    if (sproutMesh.visible) setSprouts(si === 11 ? prog(t, wFlat, 2.6, ease.linear) : 1);
    const G = si < 12 ? 0 : si === 12 ? prog(t, wVines - 0.1, D(12) - 0.2, ease.inOut) : 1;
    setVines(G);
    // lit windows (S15 on)
    litMesh.count = si >= 15 ? Math.floor(L.lit.length * (si === 15 ? prog(t, T0(15) + 0.3, 3.6, ease.in) : 1)) : 0;
    // corridor walkers (S8, S14)
    walkers.forEach((o, k) => {
      const vis = si === 8 || si === 14; o.p.visible = vis; if (!vis) return;
      const x = o.x0 + o.v * (t - T0(si)) * 1.2, a = along(x, -5.2, o.f * FH + 0.22);
      o.p.position.set(a.p.x, a.p.y, a.p.z); o.p.position.y += Math.abs(Math.sin(t * 6 + k)) * 0.05; o.p.rotation.y = a.ry + (o.v > 0 ? 0 : Math.PI);
    });
    fill.intensity = si === 8 || si === 14 ? 1.1 : 0;
    // breeze (S14)
    swing.forEach(o => { o.piv.visible = si === 14; o.piv.rotation.x = Math.sin(t * 3 + o.ph) * 0.35 + 0.2; });
    streaks.forEach((o, k) => {
      o.m.visible = si === 14; if (!o.m.visible) return;
      const f = ((t * 0.55 + o.ph) % 1), x = -205 + f * 80, a = along(x, lerp(-6.5, -3.8, o.v), hotel.position.y + 4 * FH + 0.6 + o.y * 2.2);
      o.m.position.copy(a.p); o.m.rotation.y = a.ry; o.m.material.opacity = 0.7 * Math.sin(f * Math.PI);
    });

    // stream + rain + animals (S9-S10)
    streamUp.visible = si === 9 || si === 10; streamLo.visible = si === 10 && lift > 0.5;
    rainMesh.visible = si === 9;
    if (si === 9) {
      const c = along(GX, -12, 0).p;
      rain.forEach((o, i) => { const q = rainSeed[i]; const y = groundH(c.x, c.z) + 30 - ((t * 22 + q[2] * 30) % 30); _o.position.set(c.x - 18 + q[0] * 36, y, c.z - 10 + q[1] * 20); _o.rotation.set(0, 0, 0.12); _o.scale.set(0.05, 1.6, 0.05); _o.updateMatrix(); rainMesh.setMatrixAt(i, _o.matrix); });
      rainMesh.instanceMatrix.needsUpdate = true;
    }
    splash.forEach(o => { o.m.visible = si === 9; if (!o.m.visible) return; const f = (t * 1.8 + o.ph) % 1, c = along(GX, -8.6, SITE).p; o.m.position.set(c.x + Math.cos(o.a) * f * 1.6, SITE + 0.3 + Math.sin(f * Math.PI) * 1.4, c.z - Math.abs(Math.sin(o.a)) * f * 1.6); });
    animals.forEach((o, k) => {
      const vis = si === 9 || si === 10; o.g.visible = vis; if (!vis) return;
      let d;
      if (si === 9) d = lerp(-46, -14, prog(t, T0(9), D(9) * 0.8, ease.out)) + o.off;
      else d = -14 + o.off + Math.max(0, t - (wLift + 0.9)) * 6.2;
      d = Math.min(d, 58);
      const walking = si === 9 ? t < T0(9) + D(9) * 0.8 : t > wLift + 0.9;
      const x = GX + o.side + Math.sin(d * 0.08) * 2.5, z = zc(x) + d;
      o.g.position.set(x, Math.max(groundH(x, z), 0.2), z); o.g.rotation.set(0, -Math.PI / 2, 0);
      o.g.userData.walk(t + k, walking);
    });

    // --- Gus ---
    gus.visible = si === 13 || si === LAST;
    pot.visible = si === 13;
    swallow.forEach(o => (o.m.visible = false));
    if (si === 13) {
      const ry = roofY(), P0 = GA.p.clone().setY(ry), side = GA.t, nrm = GA.n;
      // fly in carrying the pot, set it down, hop back, look, vines swallow it
      const land = prog(t, T0(13) - 0.05, Math.max(0.8, wPot + 0.5 - T0(13)), ease.out);
      const hopB = prog(t, wSteps - 0.15, 0.7, ease.inOut);
      const spot = P0.clone().addScaledVector(side, -0.9);
      const gp = spot.clone().addScaledVector(side, -1.3 * hopB);
      const fly = 1 - land;
      gus.position.copy(gp).add(V3(-side.x * fly * 6, fly * 4 + (hopB > 0 && hopB < 1 ? Math.abs(Math.sin(hopB * Math.PI * 2)) * 0.25 : 0), -side.z * fly * 6));
      gus.rotation.set(0, GA.ry + Math.PI * 0 + (hopB > 0.99 ? 0 : 0), 0);
      // he faces +tangent (toward the pot) — pigeon's +x is forward
      unfoldWings(); gus.userData.flap(t, land < 0.98); if (land >= 0.98) foldWings();
      // pot hangs from his feet until landing, then sits on the roof
      if (land < 0.98) pot.position.copy(gus.position).add(V3(0.6 * side.x * GS, -0.42, 0.6 * side.z * GS)).addScaledVector(side, 0.15);
      else pot.position.copy(spot).addScaledVector(side, 0.95);
      // admire: head bob
      if (t > wAdmire - 0.2) gus.rotation.z = Math.sin(clamp((t - wAdmire + 0.2) / 0.6) * Math.PI) * 0.12;
      // swallow
      const sw = prog(t, wSwallow - 0.9, 1.1, ease.out);
      swallow.forEach((o, k) => { o.m.visible = sw > 0.01; if (!o.m.visible) return; const rr = lerp(0.9, 0.18, sw); o.m.position.copy(pot.position).add(V3(Math.cos(o.a) * rr, o.h * sw * 1.4 + 0.1, Math.sin(o.a) * rr)); o.m.scale.setScalar(Math.max(0.01, o.s * (0.3 + sw)) ); o.m.rotation.set(t + k, k, 0); });
      pot.scale.setScalar(sw > 0.9 ? Math.max(0.001, 1 - (sw - 0.9) * 10) : 1); if (sw >= 1) pot.visible = false;
      // shock: Gus leans back after
      if (t > wSwallow + 0.1) { gus.rotation.z = -0.18; gus.position.y += Math.abs(Math.sin((t - wSwallow) * 9)) * 0.06 * Math.max(0, 1 - (t - wSwallow)); }
    } else if (si === LAST) {
      const k = prog(t, T0(LAST) - 0.05, 0.5, ease.out), ry = roofY() + 0.5;
      const GF = GFa.p.clone().setY(ry);
      gus.position.set(GF.x - GFa.n.x * (1 - k) * 2.5, GF.y + Math.sin(k * Math.PI) * 0.6 + (k >= 0.97 ? Math.abs(Math.sin(t * 3.2)) * 0.02 : 0), GF.z - GFa.n.z * (1 - k) * 2.5);
      const ac = finalCamAng(t);
      gus.rotation.set(0, ac - 0.85 + Math.sin(t * 2.0) * 0.06, 0);
      unfoldWings(); gus.userData.flap(t, k < 0.97); if (k >= 0.97) foldWings();
    }
  });

  // ---------------- camera ----------------
  const aOut = Math.atan2(-GFa.n.z, GFa.n.x);
  function finalCamAng(t) { const u = clamp((t - T0(LAST)) / (END - T0(LAST))); return aOut + Math.PI + 0.6 - 1.2 * u; }
  const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3();
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1); cam.getWorldDirection(_f);
    // shadow focus: a point ahead of the camera
    focus.copy(cam.position).addScaledVector(_f, curSi === 6 || curSi === 16 || curSi === TITLE ? 160 : 60);
    // viewfinder + flash (S2)
    const vOn = curSi === 2;
    vf.forEach(m => (m.visible = vOn)); flash.visible = vOn && t > wPhoto - 0.05 && t < wPhoto + 0.4;
    if (vOn) {
      const Dd = 4, half = Dd * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), w = half * 1.5, h = half * 1.9, th = 0.05;
      const k = popK(t, T0(2) + 0.05, 0.3);
      const set = (m, ox, oy, sx, sy) => { m.position.copy(cam.position).addScaledVector(_f, Dd).addScaledVector(_r, ox).addScaledVector(_u, oy); m.quaternion.copy(cam.quaternion); m.scale.set(Math.max(0.001, sx * k), Math.max(0.001, sy * k), 1); };
      set(vf[0], 0, h / 2 - 0.25, w, th); set(vf[1], 0, -h / 2 - 0.25, w, th); set(vf[2], -w / 2, -0.25, th, h); set(vf[3], w / 2, -0.25, th, h);
      if (flash.visible) { flash.position.copy(cam.position).addScaledVector(_f, 1); flash.quaternion.copy(cam.quaternion); flash.scale.set(3, 5, 1); flash.material.opacity = 0.85 * (1 - (t - wPhoto + 0.05) / 0.45); }
    }
    kit.popScale(bHey, curSi === 13 && t > wSwallow + 0.15 ? popK(t, wSwallow + 0.15, 0.3) : 0);
    if (curSi === 13) bHey.position.copy(gus.position).add(V3(0, 1.05, 0)).addScaledVector(_r, 0.25);
    kit.popScale(bNext, curSi === LAST && t > T0(LAST) + 0.5 ? popK(t, T0(LAST) + 0.5, 0.3) : 0);
    if (curSi === LAST) {
      bNext.position.copy(gus.position).addScaledVector(_r, 0.55).addScaledVector(_u, 0.5);
      if (DEBUG_GUS) {
        gus.updateMatrixWorld();
        const pc = cam.clone(); pc.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * 16 / 9)); pc.aspect = 9 / 16; pc.updateProjectionMatrix(); pc.updateMatrixWorld();
        const bc = new THREE.Vector3(0, 0.86, 0).applyMatrix4(gus.matrixWorld).project(pc);
        const hd = new THREE.Vector3(0.68, 1.47, 0).applyMatrix4(gus.matrixWorld).project(pc);
        const ft = new THREE.Vector3(0.05, 0, 0).applyMatrix4(gus.matrixWorld).project(pc);
        const xs = []; gus.traverse(o => { if (!o.isMesh) return; o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox; for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) xs.push(new THREE.Vector3(x, y, z).applyMatrix4(o.matrixWorld).project(pc).x); });
        bNext.updateMatrixWorld(); const nb = bNext.position.clone().project(pc), nt = bNext.position.clone().addScaledVector(_u, bNext.scale.y).project(pc);
        console.error(`[gus] t=${t.toFixed(2)} width=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTopY=${((1 - hd.y) / 2 * 100).toFixed(1)}% feetY=${((1 - ft.y) / 2 * 100).toFixed(1)}% nextTop=${((1 - nt.y) / 2 * 100).toFixed(1)}% nextBot=${((1 - nb.y) / 2 * 100).toFixed(1)}%`);
      }
    }
  });
  const follow0 = dir.follow.bind(dir);
  dir.follow = (t0, fn, amt = 1) => follow0(t0, (t, u) => {
    const r2 = fn(t, u), d = Math.hypot(r2.pos[0] - r2.look[0], r2.pos[1] - r2.look[1], r2.pos[2] - r2.look[2]), A = 0.02 * Math.min(d, 60) * amt;
    return { pos: [r2.pos[0] + Math.sin(t * 1.9) * A + Math.sin(t * 6.3) * A * 0.3, r2.pos[1] + Math.sin(t * 2.7 + 1) * A * 0.6, r2.pos[2] + Math.cos(t * 1.6) * A], look: [r2.look[0] + Math.sin(t * 2.3 + 2) * A * 0.8, r2.look[1] + Math.cos(t * 2.9) * A * 0.5, r2.look[2] + Math.sin(t * 1.4) * A * 0.8] };
  });
  const A3 = (x, v, y) => { const a = along(x, v, y); return [a.p.x, y, a.p.z]; };
  const gH = (x, z) => groundH(x, z);

  // S0 hook: skim fast over the canopy toward the rock, birds lifting, then rise to see the whole rock
  dir.follow(0, (t, u) => {
    const k = ease.linear(u), x = lerp(200, 255, k) + Math.sin(t * 2.2) * 6, z = lerp(1930, 1300, k);
    const rise = ease.inOut(clamp((u - 0.5) / 0.5));
    const y = gH(x, z) + 17.5 + Math.sin(t * 5) * 0.6 + rise * 34;
    return { pos: [x, y, z], look: [lerp(x + 4, RK[0], rise), lerp(y - 26, 100, rise), lerp(z - 60, RK[2], rise)] };
  }, 0.7);
  // S1 tower slams up at the foot of the rock: low, looking up
  dir.follow(T0(1), (t, u) => ({ pos: [TP1[0] + lerp(-48, 24, u), lerp(5, 16, u), TP1[2] + lerp(80, 66, u)], look: [TP1[0] - 10, lerp(35, 75, u), TP1[2] - 40] }), 0.8);
  // S2 tourists' viewpoint, photo frame
  dir.follow(T0(2), (t, u) => ({ pos: [TP1[0] + lerp(16, -16, u), 2.6 + u * 0.8, TP1[2] + 90 - u * 8], look: [TP1[0] - 25 + lerp(6, -6, u), 66, TP1[2] - 90] }), 0.6);
  // S3 chase the flying tower to the cliff
  dir.follow(T0(3), (t, u) => {
    const tp = towerG.position, B = along(0, 0, SITE).p;
    const k = clamp((t - wMove) / Math.max(1.2, wCliff + 0.6 - wMove));
    const pos = [tp.x + lerp(60, 90, k), tp.y + lerp(60, 30, k) + 30, tp.z + lerp(170, 200, k)];
    return { pos, look: [lerp(tp.x, B.x, 0.4) - 10, tp.y + 35, lerp(tp.z, B.z, 0.5)] };
  }, 0.4);
  // S4-S5 tower on the cliff over the forest; then pull back as it tips and stretches
  dir.follow(T0(4), (t, u) => {
    const k = clamp((t - T0(4)) / (D(4) + D(5))), back = ease.inOut(clamp((t - wStretch + 0.4) / 1.6));
    const kk = clamp((t - T0(4)) / D(4));
    const near = [lerp(-75, 50, kk), lerp(22, 78, kk), lerp(95, 62, kk)], farP = [80, 330, 1050];
    const pos = near.map((v, i) => lerp(v, farP[i], back));
    const look = [lerp(8, 0, back), lerp(lerp(40, 85, kk), SITE, back), lerp(0, 10, back)];
    return { pos, look };
  }, 0.4);
  // S6 sweep along the long thin bar, high
  dir.follow(T0(6), (t, u) => ({ pos: [lerp(-560, -180, u), lerp(110, 80, u), lerp(200, 150, u)], look: [lerp(-140, 260, u), SITE + 6, lerp(10, 0, u)] }), 0.5);
  // S7 behind/above the corridor line: boulders in the way
  dir.follow(T0(7), (t, u) => { const x = lerp(35, -30, u); return { pos: A3(x, 2, SITE + 40), look: A3(x - 40, -8.5, SITE + 6) }; }, 0.7);
  // S8 inside the back corridor (floor 2), gliding past a boulder
  dir.follow(T0(8), (t, u) => { const x = lerp(-4, -46, u); return { pos: A3(x, -3.8, SITE + FH + 1.7), look: A3(-60, -6.0, SITE + FH + 1.2) }; }, 0.5);
  // S9-S10 the gully: behind the animals, then low beside the lifting building
  dir.follow(T0(9), (t, u) => {
    const k = ease.inOut(clamp((t - wLift + 0.2) / 1.6));
    const p9 = A3(GX + lerp(-3, 1.5, u), lerp(-42, -27, u), 0), l9 = A3(GX + 0.5, -12, 0);
    p9[1] = gH(p9[0], p9[2]) + 2.4; l9[1] = gH(l9[0], l9[2]) + 2.5;
    const p10 = A3(GX + lerp(12, 6, clamp((t - T0(10)) / D(10))), 30, 0), l10 = A3(GX - 2, -4, 0);
    p10[1] = gH(p10[0], p10[2]) + 2.2; l10[1] = SITE + 3.5;
    return { pos: p9.map((v, i) => lerp(v, p10[i], k)), look: l9.map((v, i) => lerp(v, l10[i], k)) };
  }, 0.4);
  // S11-S12 over the roof, planters then vines spreading; rise in front of the facade
  dir.follow(T0(11), (t, u) => {
    const k = clamp((t - T0(11)) / (D(11) + D(12))), out = ease.inOut(clamp((t - T0(12) + 0.3) / 1.4));
    const x = lerp(-330, -200, k);
    const pA = A3(x, lerp(13, 10, k), SITE + LIFT + BH + lerp(6, 4, k)), lA = A3(x + 22, 3, SITE + LIFT + BH - 3);
    const pB = A3(x + 20, 46, SITE + LIFT + lerp(8, 26, clamp((t - T0(12)) / D(12)))), lB = A3(x + 40, 0, SITE + LIFT + BH * 0.5);
    return { pos: pA.map((v, i) => lerp(v, pB[i], out)), look: lA.map((v, i) => lerp(v, lB[i], out)) };
  }, 0.4);
  // S13 Gus on the roof, side view
  dir.follow(T0(13), (t, u) => {
    const ry = SITE + LIFT + BH + 0.35, c = GA.p.clone().setY(ry + 0.4).addScaledVector(GA.t, -1.5);
    const pos = c.clone().addScaledVector(GA.n, lerp(4.3, 3.0, u)).addScaledVector(GA.t, lerp(0.8, -1.4, u)).setY(ry + lerp(2.3, 1.4, u));
    return { pos: pos.toArray(), look: aimAt(pos.toArray(), c.toArray(), 0, -0.42) };
  }, 0.6);
  // S14 inside the upper back corridor, breeze
  dir.follow(T0(14), (t, u) => { const x = lerp(-128, -180, u); return { pos: A3(x, -4.6, SITE + LIFT + 4 * FH + 1.8), look: A3(x - 18, -6.2, SITE + LIFT + 4 * FH + 1.3) }; }, 0.5);
  // S15 along the facade as the rooms light up
  dir.follow(T0(15), (t, u) => { const x = lerp(230, 170, u); return { pos: A3(x, 19, SITE + LIFT + lerp(12, 17, u)), look: A3(x - 30, 4, SITE + LIFT + 9) }; }, 0.4);
  // S16 low over the reservoir
  dir.follow(T0(16), (t, u) => ({ pos: [lerp(-120, 60, u), lerp(5, 9, u), 260], look: [lerp(-60, 80, u), SITE + 12, 0] }), 0.4);
  // TITLE: golden hero sweep
  dir.follow(T0(TITLE), (t, u) => ({ pos: [lerp(260, 60, u), lerp(70, 55, u), lerp(330, 270, u)], look: [lerp(60, -40, u), SITE + 14, 0] }), 0.4);
  // LAST: Gus on the front parapet, camera gliding round him outside the building
  const gc = () => new THREE.Vector3(GFa.p.x, SITE + LIFT + BH + 0.85 + 0.86 * GS, GFa.p.z);
  dir.follow(T0(LAST), (t, u) => {
    const a = finalCamAng(t), d = 4.4, c = gc();
    const pos = [c.x + Math.cos(a) * d, c.y + 2.2, c.z - Math.sin(a) * d];
    return { pos, look: aimAt(pos, [c.x, c.y, c.z], -0.1, -0.58) };
  }, 0.6);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [wFort, wTower, wPhoto, wEleven, wLight, wTip, wKm, wBoulders, wKeep, wColumns, wFlat, wGreen, wSwallow, wBreeze, w1994, wRooms, wDisap, T0(TITLE) + 0.4];
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: wTower, type: 'thud' }, { t: wPhoto, type: 'pop' }, { t: wTip + 0.8, type: 'thud' }, { t: wLift + 1.2, type: 'thud' }, { t: wSwallow, type: 'pop' }, { t: T0(TITLE) + 0.4, type: 'ding' }, { t: T0(LAST) + 0.5, type: 'pop' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
