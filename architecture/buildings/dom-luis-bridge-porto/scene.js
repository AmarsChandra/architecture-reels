// Dom Luís I Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 2 m. Bridge along X (Porto / Ribeira at -X, Vila Nova de Gaia at +X); the Douro runs along Z.
import { XA, HY, TOP_R, BOT_R, LDY, LDX, UDY, UDX, RIVER, QY, NP, nodeX, topY, botY, ribZ, ground, seg, growSeg, chop, withFollow,
  facadeTexture, lodgeTexture, upperDeckTexture, lowerDeckTexture, cobbleTexture, miniCar, bus, cyclist, tram, rabelo, tourBoat, steamTrain, umbrella } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  scene.fog.near = 300; scene.fog.far = 1300;
  const L = (text, pos, h, o) => { const l = kit.label(scene, text, pos, h, o); l.visible = false; return l; };
  const B = (text, pos, h) => { const b = kit.bubble(scene, text, pos, h); b.visible = false; return b; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

  // ---------------- terrain: river, quays, stepped slopes, cliff tops ----------------
  { const wm = kit.water(scene, [4000, 4000], [0, -0.6, 0]); wm.material = new THREE.MeshStandardMaterial({ color: 0x4f93b8, roughness: 0.35, metalness: 0.1 }); }
  const sea = chop(scene, 0x4f93b8, 200, 56); sea.position.y = -0.45;
  const EARTH = 0xc8b48e, EARTH2 = 0xbba67f;
  for (const s of [-1, 1]) {
    for (let a = RIVER; a < 104; a += 2) {
      const h = ground(s * (a + 1)) + 6;
      kit.box(scene, [2.02, h, 900], (a / 2) % 2 ? EARTH : EARTH2, [s * (a + 1), -6, -100]);
    }
    kit.box(scene, [600, 32, 900], 0xc9c0a8, [s * 404, -6, -100]);
  }
  const cob = cobbleTexture(); cob.repeat.set(3, 200);
  const cobMat = new THREE.MeshStandardMaterial({ map: cob, roughness: 0.95 });
  for (const s of [-1, 1]) {
    const q = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 900), cobMat); q.position.set(s * 47, QY + 0.05, -100); q.receiveShadow = true; scene.add(q);
    kit.box(scene, [0.8, 0.9, 900], 0x9e9384, [s * 42.4, QY, -100]);                 // quay kerb
    const st = new THREE.Mesh(new THREE.BoxGeometry(8, 0.3, 900), cobMat); st.position.set(s * 104, UDY - 0.35, -100); st.receiveShadow = true; scene.add(st);
  }

  // ---------------- houses (instanced): Ribeira on -X, Gaia on +X with wine lodges at the quay ----------------
  const stairZ = [13, 31];
  const excl = (x, z) => Math.abs(z) < 9.5 || (x < 0 && z > stairZ[0] && z < stairZ[1]) || (Math.abs(z + 34) < 6 && Math.abs(x) < 70);
  const houseCols = [0xe3a94e, 0xd06a43, 0xf1dc8e, 0x86aed2, 0xeaa6a0, 0xf4f0e6, 0x95c08f, 0xf0c35a, 0xb9d3e6, 0xe58a5c];
  const fac = facadeTexture();
  const houses = [], roofs = [];
  const rH = rng(17);
  for (const s of [-1, 1]) for (let a = 54; a < 100; a += 4.4) for (let z = -230; z < 230; z += 3.5) {
    if (s > 0 && a < 66) continue;                       // lodges there
    const x = s * a; if (excl(x, z)) continue;
    const gy = ground(x), h = 5 + rH() * 4.5 + (a < 60 ? 1.5 : 0);
    houses.push({ x, y: gy - 2, z, w: 4.1, h: h + 2, d: 3.25, c: houseCols[Math.floor(rH() * houseCols.length)] });
    roofs.push({ x, y: gy - 2 + h + 2, z, w: 4.4, h: 0.7, d: 3.5, c: rH() > 0.5 ? 0xb5532f : 0xa64a2a });
  }
  const instBoxes = (list, material) => {
    const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
    const im = new THREE.InstancedMesh(geo, material, list.length); im.castShadow = true; im.receiveShadow = true;
    const m4 = new THREE.Matrix4(), col = new THREE.Color();
    list.forEach((b, i) => { m4.makeScale(b.w, b.h, b.d); m4.setPosition(b.x, b.y, b.z); im.setMatrixAt(i, m4); im.setColorAt(i, col.setHex(b.c)); });
    scene.add(im); return im;
  };
  instBoxes(houses, new THREE.MeshStandardMaterial({ map: fac, roughness: 0.85 }));
  instBoxes(roofs, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }));
  // wine lodges on the Gaia quay (long whitewashed sheds, terracotta roofs)
  const lt = lodgeTexture(); const lodgeMat = new THREE.MeshStandardMaterial({ map: lt, roughness: 0.9 });
  for (let z = -220; z < 220; z += 19) {
    if (excl(60, z) || excl(60, z + 16)) continue;
    for (const [a, hh] of [[57.5, 4.5], [63, 6]]) {
      const gy = ground(a + 3);
      const m = new THREE.Mesh(new THREE.BoxGeometry(9, hh + (gy - QY), 16), lodgeMat); m.position.set(a, QY + (hh + gy - QY) / 2, z + 8); m.castShadow = m.receiveShadow = true; scene.add(m);
      const r = kit.box(scene, [10, 1.4, 16.6], 0xb5532f, [a, QY + hh + gy - QY - 0.3, z + 8]); r.scale.x = 1;
    }
  }
  // cliff-top towns and streets
  kit.city(scene, [-420, -400, -110, 260], { seed: 21, minH: 6, maxH: 26, cell: 14, fill: 0.85 }).position.y = UDY - 0.5;
  kit.city(scene, [110, -400, 420, 260], { seed: 22, minH: 6, maxH: 24, cell: 14, fill: 0.85 }).position.y = UDY - 0.5;
  const streetCars = [];
  for (const s of [-1, 1]) for (let n = 0; n < 22; n++) {
    const c = miniCar(kit, scene, P.cars[n % 7]); streetCars.push({ c, s, lane: s * 104 + (n % 2 ? 1.6 : -1.6), dir: n % 2 ? 1 : -1, z0: n * 37, v: 9 + (n % 4) });
  }
  const topWalkers = [];
  for (const s of [-1, 1]) for (let n = 0; n < 26; n++) topWalkers.push({ p: kit.person(scene, [0, 0, 0], 0.62), x: s * (101 + (n % 3)), z0: n * 31, v: (n % 2 ? 1 : -1) * (1.4 + (n % 3) * 0.3) });

  // quay life: crowd and cafe umbrellas on the Ribeira quay
  const quayCrowd = kit.crowd(scene, 46, [-51, 32, -44, 70], QY + 0.2, 5); quayCrowd.forEach(p => p.scale.setScalar(0.62));
  const gaiaCrowd = kit.crowd(scene, 30, [44, 14, 50, 60], QY + 0.2, 8); gaiaCrowd.forEach(p => p.scale.setScalar(0.62));
  const umbCols = [0xe86a5c, 0xf2c14e, 0xf4f1ea, 0x4f8fd6, 0x6cc3a0];
  const umbs = [];
  for (let k = 0; k < 12; k++) { const z = 12 + k * 4.2; umbs.push(umbrella(kit, scene, [-49 + (k % 2) * 3, QY + 0.2, z], umbCols[k % 5])); kit.person(scene, [-48.2 + (k % 2) * 3, QY + 0.2, z + 0.9], 0.6); }

  // boats
  const boats = [];
  const addBoat = (g, x, v, z0, range = 520) => { boats.push({ g, x, v, z0, range }); return g; };
  [[-30, 5, 40], [24, -4, 190], [-12, 4.5, 330], [32, 5.5, 120], [8, -5, 420]].forEach(([x, v, z0], i) => addBoat(rabelo(kit, scene, i % 2 ? 0xf2ead8 : 0xe9d9b8), x, v, z0));
  [[-20, -6, 260], [14, 6, 60], [28, -7, 380]].forEach(([x, v, z0]) => addBoat(tourBoat(kit, scene), x, v, z0));
  const heroBoat = rabelo(kit, scene, 0xf6eedc);          // the hook boat beside the camera
  on(t => boats.forEach(b => { const z = -260 + (((b.z0 + b.v * t) % b.range) + b.range) % b.range; b.g.position.set(b.x, Math.sin(t * 2 + b.z0) * 0.12, z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));

  // ---------------- zigzag stairs down the Ribeira slope (S0-S2) ----------------
  const stairPts = [];
  { let zSide = 0; for (let x = -100; x <= -54; x += 5.75) { stairPts.push(V3(x, ground(x) + 0.35, zSide ? stairZ[1] - 2 : stairZ[0] + 2)); zSide ^= 1; } }
  stairPts.push(V3(-48, QY + 0.35, 22));
  const stairMat = kit.mat(0xd9cfbd);
  for (let k = 0; k < stairPts.length - 1; k++) {
    const a = stairPts[k], b = stairPts[k + 1], len = a.distanceTo(b);
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.35, len), stairMat); m.position.copy(a).lerp(b, 0.5); m.lookAt(b); m.castShadow = m.receiveShadow = true; scene.add(m);
    kit.box(scene, [2.2, 0.6, 2.2], 0xcbbfa9, [b.x, b.y - 0.6, b.z]);
  }
  const stairCurve = new THREE.CatmullRomCurve3(stairPts, false, 'catmullrom', 0.01);
  const stairLen = stairCurve.getLength();
  const stairWalkers = [];
  for (let n = 0; n < 16; n++) stairWalkers.push({ p: kit.person(scene, [0, 0, 0], 0.62), f0: n / 16, side: (n % 2 ? 0.45 : -0.45) });
  const heroWalker = stairWalkers[5];
  const phew = B('Phew!', [0, 0, 0], 2.2);

  // ---------------- naive flat bridge at river level (S1-S3) ----------------
  const flat = new THREE.Group(); flat.position.set(-46, 0, 0); scene.add(flat);
  kit.box(flat, [92, 0.9, 5.6], 0xb8bec4, [46, 2.4, 0]); kit.box(flat, [92, 0.5, 0.25], 0xe9e5dc, [46, 3.3, 2.7]); kit.box(flat, [92, 0.5, 0.25], 0xe9e5dc, [46, 3.3, -2.7]);
  for (let k = 1; k < 6; k++) kit.box(flat, [1.6, 5, 4], 0xcfc8bb, [k * 15.3, -2.6, 0]);
  const flatCars = []; for (let n = 0; n < 18; n++) { const c = miniCar(kit, flat, P.cars[n % 7]); flatCars.push(c); }

  // ---------------- old suspension bridge, upstream at z = -34 (S3 .. S17) ----------------
  const OZ = -34;
  const old = new THREE.Group(); scene.add(old);
  const stone = kit.mat(0xd8ccb4);
  for (const s of [-1, 1]) for (const dz of [-3.4, 3.4]) {
    kit.box(old, [2.6, 14, 2.6], 0xd8ccb4, [s * 45, QY, OZ + dz]);
    kit.box(old, [3.2, 1.0, 3.2], 0xc9bca2, [s * 45, QY + 14, OZ + dz]);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.4, 2.4, 4), stone); cap.position.set(s * 45, QY + 16.2, OZ + dz); cap.rotation.y = Math.PI / 4; old.add(cap);
  }
  const oldDeckSegs = [];
  const odN = 18;
  for (let k = 0; k < odN; k++) { const x = -45 + (k + 0.5) * 90 / odN; const m = kit.box(old, [90 / odN + 0.05, 0.6, 5.2], 0x9a8466, [x, 0, OZ]); oldDeckSegs.push({ m, x }); }
  const oldCableMat = kit.mat(0x3b3b3b);
  const oldCables = [];
  for (const dz of [-2.7, 2.7]) for (let k = 0; k < 24; k++) {
    const xa = -45 + k * 90 / 24, xb = xa + 90 / 24, ca = x => QY + 15 - 9.5 * (1 - (x / 45) ** 2);
    oldCables.push(seg(old, V3(xa, ca(xa), OZ + dz), V3(xb, ca(xb), OZ + dz), 0.22, oldCableMat));
    if (k > 0) oldCables.push(seg(old, V3(xa, ca(xa), OZ + dz), V3(xa, 4.6, OZ + dz), 0.08, oldCableMat));
  }
  const jam = [];
  for (let n = 0; n < 26; n++) {
    const g = n % 4 === 1 ? bus(kit, old, 0xf1e6c8) : miniCar(kit, old, P.cars[n % 7]);
    jam.push({ g, x: -41 + (n % 13) * 6.4 + (n % 4 === 1 ? 1.6 : 0), z: OZ + (n < 13 ? 1.2 : -1.2), ph: n * 0.7 });
  }
  const honk = B('HONK!', [0, 0, 0], 2.0);
  const oldDeckY = (x, t, amt) => 4.6 - amt * (1 - (x / 45) ** 2) * (1 + 0.35 * Math.sin(t * 5.5 + x * 0.12));

  // ---------------- the arch: two crescent ribs of riveted iron ----------------
  const iron = kit.mat(0x5c6268, { unique: true, roughness: 0.7 });
  const ironDark = kit.mat(0x4a4f55, { unique: true, roughness: 0.75 });
  const archMembers = [];
  const addA = (k, A, Bp, w, m = iron) => archMembers.push({ x: Math.max(A.x, Bp.x), m: seg(scene, A, Bp, w, m) });
  for (let k = 0; k < NP; k++) {
    const xa = nodeX(k), xb = nodeX(k + 1);
    for (const s of [-1, 1]) {
      const za = s * ribZ(xa), zb = s * ribZ(xb);
      addA(k, V3(xa, topY(xa), za), V3(xb, topY(xb), zb), 0.95);
      addA(k, V3(xa, botY(xa), za), V3(xb, botY(xb), zb), 1.05);
      if (k > 0) addA(k, V3(xa, botY(xa), za), V3(xa, topY(xa), za), 0.4, ironDark);
      if (k % 2 === 0) addA(k, V3(xa, botY(xa), za), V3(xb, topY(xb), zb), 0.3, ironDark);
      else addA(k, V3(xa, topY(xa), za), V3(xb, botY(xb), zb), 0.3, ironDark);
    }
    if (k > 0) {
      addA(k, V3(xa, topY(xa), -ribZ(xa)), V3(xa, topY(xa), ribZ(xa)), 0.3, ironDark);
      addA(k, V3(xa, botY(xa), -ribZ(xa)), V3(xa, botY(xa), ribZ(xa)), 0.35, ironDark);
      addA(k, V3(xa, botY(xa), -ribZ(xa)), V3(xb, botY(xb), ribZ(xb)), 0.2, ironDark);
      addA(k, V3(xa, botY(xa), ribZ(xa)), V3(xb, botY(xb), -ribZ(xb)), 0.2, ironDark);
    }
  }
  // hinge abutments
  for (const s of [-1, 1]) { kit.box(scene, [5, 4.2, 11], 0xcdbfa6, [s * (XA + 0.6), -3.4, 0]); for (const z of [-4.3, 4.3]) kit.box(scene, [1.8, 1.2, 1.8], 0x3d4247, [s * XA, 0.2, z]); }
  const lbl172 = L('172 M', [0, topY(0) + 9, 0], 5.5);

  // ---------------- lower deck (hangs from the arch) ----------------
  const ldTex = lowerDeckTexture(); ldTex.repeat.x = 12;
  const sideMat = kit.mat(0x51575d);
  const lower = new THREE.Group(); scene.add(lower);
  { const m = new THREE.Mesh(new THREE.BoxGeometry(2 * LDX, 0.9, 5.6), [sideMat, sideMat, new THREE.MeshStandardMaterial({ map: ldTex, roughness: 0.9 }), sideMat, sideMat, sideMat]); m.position.set(0, LDY - 0.45, 0); m.castShadow = m.receiveShadow = true; lower.add(m); }
  for (const s of [-1, 1]) {
    kit.box(lower, [2 * LDX, 0.12, 0.12], 0x2f3337, [0, LDY + 1.0, s * 2.75]);
    for (let x = -LDX; x <= LDX; x += 2) kit.box(lower, [0.1, 1.0, 0.1], 0x2f3337, [x, LDY, s * 2.75]);
    for (let x = -LDX; x < LDX; x += 3) seg(lower, V3(x, LDY - 0.9, s * 2.85), V3(x + 3, LDY - 0.1, s * 2.85), 0.14, ironDark);
  }
  // abutments on the quays
  for (const s of [-1, 1]) { kit.box(scene, [5, LDY - QY, 7.5], 0xd3c6ad, [s * (LDX + 1.5), QY, 0]); kit.box(scene, [6, 1, 8.5], 0xc4b69b, [s * (LDX + 1.5), LDY - 0.6, 0]); }
  const hangers = [];
  for (let k = 1; k < NP; k++) {
    const x = nodeX(k), yb = botY(x);
    if (yb > LDY + 1) for (const s of [-1, 1]) hangers.push({ m: seg(scene, V3(x, yb, s * ribZ(x)), V3(x, LDY - 0.6, s * 2.9), 0.22, ironDark), k });
  }
  const lowerTraffic = [];
  for (let n = 0; n < 16; n++) {
    const kind = n % 5 === 2 ? 'bus' : n % 5 === 4 ? 'bike' : 'car';
    const g = kind === 'bus' ? bus(kit, lower) : kind === 'bike' ? cyclist(kit, lower, P.cars[n % 7]) : miniCar(kit, lower, P.cars[n % 7]);
    const dirn = n % 2 ? 1 : -1;
    lowerTraffic.push({ g, dir: dirn, lane: kind === 'bike' ? dirn * 1.75 : dirn * 1.0, x0: n * 23, v: kind === 'bike' ? 3.2 : 7 + (n % 3) });
  }
  const lowerWalkers = [];
  for (let n = 0; n < 14; n++) lowerWalkers.push({ p: kit.person(lower, [0, LDY, 0], 0.6), z: (n % 2 ? 1 : -1) * 2.4, x0: n * 13, v: (n % 3 ? 1 : -1) * 1.5 });

  // ---------------- upper deck (rides on the arch, ends on iron towers) ----------------
  const udTex = upperDeckTexture();
  const latTex = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
    g.strokeStyle = '#4d535a'; g.lineWidth = 7; g.strokeRect(3, 3, 122, 58);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.lineTo(128, 0); g.moveTo(0, 64); g.lineTo(64, 0); g.lineTo(128, 64); g.stroke();
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = THREE.RepeatWrapping; return tx;
  })();
  const deckPiece = (parent, x0, x1) => {
    const len = x1 - x0, cx = (x0 + x1) / 2;
    const top = udTex.clone(); top.repeat.x = len / 6; top.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.BoxGeometry(len + 0.04, 0.6, 6.4), [sideMat, sideMat, new THREE.MeshStandardMaterial({ map: top, roughness: 0.9 }), sideMat, sideMat, sideMat]);
    m.position.set(cx, UDY - 0.3, 0); m.castShadow = m.receiveShadow = true; parent.add(m);
    const lt2 = latTex.clone(); lt2.repeat.x = len / 3.2; lt2.needsUpdate = true;
    const lm = new THREE.MeshStandardMaterial({ map: lt2, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 });
    for (const s of [-1, 1]) {
      const gm = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.6), lm); gm.position.set(cx, UDY - 1.4, s * 3.15); gm.castShadow = true; parent.add(gm);
      kit.box(parent, [len, 0.12, 0.12], 0x2f3337, [cx, UDY + 1.0, s * 3.15]);
      for (let x = x0; x <= x1; x += 2) kit.box(parent, [0.1, 1.0, 0.1], 0x2f3337, [x, UDY, s * 3.15]);
    }
    return m;
  };
  const upperC = new THREE.Group(); scene.add(upperC);
  deckPiece(upperC, -44, 44);
  const outer = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(s * 44, UDY, 0); scene.add(g);
    const inner = new THREE.Group(); inner.position.set(-s * 44, -UDY, 0); g.add(inner);
    const pieces = [];
    for (let k = 0; k < 7; k++) { const a = 44 + k * 8, b = a + 8; const pg = new THREE.Group(); inner.add(pg); deckPiece(pg, s < 0 ? -b : a, s < 0 ? -a : b); pieces.push(pg); }
    return { s, g, pieces };
  });
  const posts = [];
  for (let k = 1; k < NP; k++) { const x = nodeX(k), y = topY(x); if (y < UDY - 1.7) for (const s of [-1, 1]) posts.push({ m: seg(scene, V3(x, y, s * Math.min(ribZ(x), 3.0)), V3(x, UDY - 0.6, s * 3.0), 0.4, iron), k }); }
  const towers = [];
  for (const s of [-1, 1]) for (const a of [54, 68, 82]) {
    const g = new THREE.Group(); const gy = ground(s * a); g.position.set(s * a, gy, 0); scene.add(g);
    const H = UDY - 1.9 - gy, bw = 2.4 + H * 0.06, bd = 3.4 + H * 0.05, tw = 1.6, td = 2.9;
    const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [i, j] of legs) seg(g, V3(i * bw, 0, j * bd), V3(i * tw, H, j * td), 0.55, iron);
    for (let y = 2.5; y < H; y += 3) {
      const k0 = y / H, k1 = Math.min(1, (y + 3) / H);
      const w0 = lerp(bw, tw, k0), d0 = lerp(bd, td, k0), w1 = lerp(bw, tw, k1), d1 = lerp(bd, td, k1);
      for (const j of [-1, 1]) { seg(g, V3(-w0, y, j * d0), V3(w0, y, j * d0), 0.22, ironDark); if (y + 3 < H) seg(g, V3(-w0, y, j * d0), V3(w1, y + 3, j * d1), 0.14, ironDark); }
      for (const i of [-1, 1]) seg(g, V3(i * w0, y, -d0), V3(i * w0, y, d0), 0.22, ironDark);
    }
    kit.box(g, [2 * tw + 1, 0.6, 2 * td + 1], 0x3d4247, [0, H, 0]);
    kit.box(g, [2 * bw + 1.5, 1.2, 2 * bd + 1.5], 0xcdbfa6, [0, -0.6, 0]);
    towers.push({ g, s, a });
  }
  const upperWalkers = [];
  for (let n = 0; n < 30; n++) upperWalkers.push({ p: kit.person(scene, [0, UDY, 0], 0.6), z: (n % 2 ? 1 : -1) * (2.3 + (n % 3) * 0.2), x0: n * 7.3, v: (n % 3 ? 1 : -1) * (1.5 + (n % 4) * 0.25) });
  const lrt = tram(kit, scene);
  const lblDecks = L('2 ROADS', [0, UDY + 9, 0], 4.5);

  // ---------------- 15-storey yardstick beside the arch (S8) ----------------
  const stack = [];
  const ghost = kit.mat(0xf4f1ea, { unique: true, transparent: true, opacity: 0.92 });
  for (let f = 0; f < 15; f++) {
    const g = new THREE.Group(); g.position.set(0, HY + f * 1.5, 15); scene.add(g);
    kit.box(g, [9, 1.35, 7], 0, [0, 0, 0], { material: ghost });
    kit.box(g, [9.05, 0.5, 7.05], 0x6f8fa8, [0, 0.45, 0]);
    stack.push(g);
  }
  const lbl45 = L('45 M', [0, HY + 15 * 1.5 + 4.5, 15], 4.5);
  const lbl395 = L('395 M', [-70, UDY + 10, 0], 6);

  // ---------------- 3,000 t = 2,000 cars (S11) ----------------
  const barge = new THREE.Group(); barge.position.set(-6, 0, 30); scene.add(barge);
  kit.box(barge, [24, 1.6, 14], 0x3a3f47, [0, -1.0, 0]); kit.box(barge, [24.2, 0.3, 14.2], 0xf2c14e, [0, 0.45, 0]);
  const NC = 2000, rC = rng(44);
  const carBody = new THREE.BoxGeometry(1.15, 0.36, 0.55), carCab = new THREE.BoxGeometry(0.6, 0.28, 0.5); carCab.translate(-0.08, 0.32, 0);
  const imBody = new THREE.InstancedMesh(carBody, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), NC);
  const imCab = new THREE.InstancedMesh(carCab, new THREE.MeshStandardMaterial({ color: 0x2d3a46, roughness: 0.5 }), NC);
  imBody.castShadow = imCab.castShadow = true; barge.add(imBody, imCab);
  const heap = [];
  { const col = new THREE.Color(); for (let i = 0; i < NC; i++) {
      const f = i / NC, hh = 9.5 * (1 - Math.pow(1 - f, 1 / 3)), rr = 9.5 * Math.pow(1 - f, 1 / 3) * Math.sqrt(rC()), a = rC() * Math.PI * 2;
      heap.push({ p: V3(Math.cos(a) * rr * 1.15, 0.6 + hh, Math.sin(a) * rr * 0.62), ry: rC() * 6.28, rx: (rC() - 0.5) * 0.8, t: f });
      imBody.setColorAt(i, col.setHex(P.cars[Math.floor(rC() * 7)]));
  } }
  const lbl3000 = L('3,000 T', [-6, 19, 30], 4.5);
  const lblCars = L('2,000 CARS', [-6, 19, 30], 4.5);

  // ---------------- the railway arch upstream (S12) ----------------
  const MZ = -240, MX = 40, MR = 28, MB = 22, MDY = 31;
  const mp = new THREE.Group(); scene.add(mp);
  const mzR = x => 5.5 - 4.2 * (1 - (x / MX) ** 2);
  for (let k = 0; k < 16; k++) {
    const xa = -MX + k * 5, xb = xa + 5, ta = x => HY + MR * (1 - (x / MX) ** 2), ba = x => HY + MB * (1 - (x / MX) ** 2);
    for (const s of [-1, 1]) {
      seg(mp, V3(xa, ta(xa), MZ + s * mzR(xa)), V3(xb, ta(xb), MZ + s * mzR(xb)), 0.8, iron);
      seg(mp, V3(xa, ba(xa), MZ + s * mzR(xa)), V3(xb, ba(xb), MZ + s * mzR(xb)), 0.8, iron);
      seg(mp, V3(xa, ba(xa), MZ + s * mzR(xa)), V3(xb, ta(xb), MZ + s * mzR(xb)), 0.25, ironDark);
    }
    if (k > 0 && ta(xa) < MDY - 1) for (const s of [-1, 1]) seg(mp, V3(xa, ta(xa), MZ + s * Math.min(mzR(xa), 1.6)), V3(xa, MDY - 0.4, MZ + s * 1.6), 0.3, iron);
  }
  kit.box(mp, [2 * UDX + 10, 0.8, 3.6], 0x4a4f55, [0, MDY - 0.8, MZ]);
  kit.box(mp, [2 * UDX + 10, 0.1, 0.12], 0xc9cdd1, [0, MDY, MZ - 0.6]); kit.box(mp, [2 * UDX + 10, 0.1, 0.12], 0xc9cdd1, [0, MDY, MZ + 0.6]);
  for (const s of [-1, 1]) for (const a of [48, 62, 78, 92]) {
    const gy = ground(s * a), H = MDY - 0.8 - gy; if (H < 1) continue;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) seg(mp, V3(s * a + i * (1.4 + H * 0.06), gy, MZ + j * (2 + H * 0.08)), V3(s * a + i * 1, MDY - 0.8, MZ + j * 1.6), 0.4, iron);
    for (let y = gy + 3; y < MDY - 1; y += 3.5) seg(mp, V3(s * a - 1.5, y, MZ - 2.2), V3(s * a + 1.5, y, MZ + 2.2), 0.15, ironDark);
  }
  const loco = steamTrain(kit, mp);
  const puffs = []; const puffGeo = new THREE.IcosahedronGeometry(0.8, 0), puffMat = kit.mat(0xf3f3ef, { unique: true });
  for (let n = 0; n < 6; n++) { const m = new THREE.Mesh(puffGeo, puffMat); mp.add(m); puffs.push({ m, ph: n / 6 }); }
  const lblSE = L('SEYRIG + EIFFEL', [0, MDY + 9, MZ], 3.2);

  // ---------------- Gus, umbrella, the applauding tram (S15-S16, S19) ----------------
  const gus = kit.pigeon(scene, 1.15); gus.visible = false;
  const umb = new THREE.Group(); gus.add(umb); umb.position.set(0.1, 1.25, 0);
  kit.rod(umb, [0, 0, 0], [0, 1.6, 0], 0.035, 0x333333);
  { const c = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.42, 8), kit.mat(0xff7ab0)); c.position.y = 1.7; c.castShadow = true; umb.add(c); }
  const bravo = B('BRAVO!', [0, 0, 0], 2.4);
  const gusPath = x => V3(x, topY(x) + 0.5, ribZ(x));
  const GX0 = -33, GX1 = -5;
  const tramStop = 4;

  // opening day (S17): crowd + bunting on the top deck
  const opening = kit.crowd(scene, 60, [-60, -2.2, 30, 2.2], UDY, 19); opening.forEach(p => { p.scale.setScalar(0.6); p.userData.x0 = p.position.x; });
  const flags = [];
  for (let k = 0; k < 24; k++) { const m = kit.box(scene, [0.9, 1.1, 0.06], [0xe86a5c, 0xf2c14e, 0x4f8fd6, 0x6cc3a0][k % 4], [-46 + k * 4, UDY + 2.6, 3.2], { center: true }); flags.push(m); }
  const lbl1886 = L('1886', [-10, UDY + 12, 0], 7);

  // titles
  const title = L('DOM LUÍS I BRIDGE', [0, UDY + 26, 0], 9);
  const sub = L('Porto · 1886', [0, UDY + 18, 0], 5);
  const next = B('Next?', [0, 0, 0], 1.6);

  // ---------------- timeline ----------------
  const tArch = T0(4) + 0.25, archDur = 1.7;
  const GUSF = V3(-14, UDY + 1.06, 3.15);                 // final perch: top of the upper-deck railing
  on(t => {
    const golden = prog(t, T0(18) - 0.3, 1.6);
    setGolden(golden);
    const focus = t < T0(1) ? [-70, 22] : t < T0(4) ? [-40, 0] : t < T0(12) ? [0, 0] : t < T0(13) ? [0, -200] : [-10, 0];
    sun.target.position.set(focus[0], 0, focus[1]); sun.position.set(focus[0] + 120, 200, focus[1] + 150);
    // chop follows the action
    const sp = t < T0(1) ? [-30, 30] : t < T0(4) ? [0, 0] : t < T0(12) ? [0, 20] : t < T0(13) ? [0, -200] : [0, 20];
    sea.position.x = Math.round(sp[0] / 10) * 10; sea.position.z = Math.round(sp[1] / 10) * 10; sea.userData.update(t, t < T0(1) ? 0.8 : 0.55);

    // ambient life
    streetCars.forEach(c => { const z = -200 + (((c.z0 + c.dir * c.v * t) % 400) + 400) % 400; c.c.position.set(c.lane, UDY - 0.2, z); c.c.rotation.y = c.dir > 0 ? -Math.PI / 2 : Math.PI / 2; });
    topWalkers.forEach(w => { const z = -200 + (((w.z0 + w.v * t) % 400) + 400) % 400; w.p.position.set(w.x, UDY - 0.2 + Math.abs(Math.sin(t * 8 + w.z0)) * 0.08, z); });
    quayCrowd.forEach((p, n) => (p.position.y = QY + 0.2 + Math.abs(Math.sin(t * 6 + n)) * 0.1));
    gaiaCrowd.forEach((p, n) => (p.position.y = QY + 0.2 + Math.abs(Math.sin(t * 5 + n)) * 0.1));
    umbs.forEach((u, k) => (u.rotation.z = Math.sin(t * 2 + k) * 0.04));
    // hook boat right beside the rising camera
    heroBoat.position.set(-33, Math.sin(t * 2.2) * 0.15, 14 + 6 * t); heroBoat.rotation.y = 0; heroBoat.visible = t < T0(2);
    heroBoat.userData.sail.rotation.y = Math.sin(t * 1.7) * 0.15;

    // stairs walkers (always busy), hero walker bubble in S2
    stairWalkers.forEach((w, n) => {
      const f = ((w.f0 + t * (n % 3 === 0 ? -0.012 : 0.018)) % 1 + 1) % 1, p = stairCurve.getPointAt(f), tg = stairCurve.getTangentAt(f);
      w.p.position.set(p.x - tg.z * w.side, p.y + Math.abs(Math.sin(t * 7 + n)) * 0.1, p.z + tg.x * w.side); w.p.rotation.y = Math.atan2(tg.x, tg.z);
    });
    { const p = heroWalker.p.position; phew.position.set(p.x + 0.4, p.y + 2.0, p.z + 0.3); show(phew, t, T0(2) + 1.2, T0(3)); }

    // S1 naive bridge slides across, cars roll; S4 it sinks away
    const slide = prog(t, T0(1) + 0.2, 1.4, ease.out), sinkF = prog(t, T0(4) - 0.1, 0.8, ease.in);
    flat.visible = t >= T0(1) && t < T0(4) + 0.8; flat.scale.x = Math.max(0.01, slide); flat.position.y = -9 * sinkF;
    flatCars.forEach((c, n) => { c.visible = slide > 0.95; c.position.set(4 + (((n * 9.1 + (t - T0(1)) * 12 * (n % 2 ? 1 : -1)) % 84) + 84) % 84, 2.85, n % 2 ? 1.2 : -1.2); c.rotation.y = n % 2 ? 0 : Math.PI; });

    // S3 old suspension bridge rises, jams, sags; S17 it comes down
    const oldUp = prog(t, T0(3) - 0.05, 0.6, ease.out), oldDown = prog(t, T0(17) + 1.2, 1.8, ease.in);
    old.visible = t >= T0(3) - 0.05 && oldDown < 1; old.position.y = -12 * (1 - oldUp) - 22 * oldDown;
    const sagAmt = t < T0(4) ? 0.25 + 0.9 * prog(t, T0(3) + 0.6, 1.5) : 0.35;
    oldDeckSegs.forEach(({ m, x }) => (m.position.y = oldDeckY(x, t, sagAmt) - 0.3));
    jam.forEach(j => { j.g.position.set(j.x + (t < T0(4) ? Math.sin(t * 1.5 + j.ph) * 0.15 : 0), oldDeckY(j.x, t, sagAmt) + Math.abs(Math.sin(t * 9 + j.ph)) * 0.05, j.z); j.g.rotation.y = j.z > OZ ? 0 : Math.PI; });
    honk.position.set(-2, 9, OZ + 2); show(honk, t, T0(3) + 1.0, T0(4));

    // S4 the arch sweeps across bank to bank
    const front = -XA + 2 * XA * prog(t, tArch, archDur, ease.inOut);
    archMembers.forEach(({ x, m }) => { m.visible = t >= tArch && x <= front + 0.01; });
    show(lbl172, t, at(/172/, T0(4)) ?? T0(4) + 2, T0(5));

    // S5 decks slide in: lower from Porto, upper from Gaia (centre piece only)
    const lowIn = prog(t, T0(5) + 0.25, 1.1, ease.out), upIn = prog(t, T0(5) + 0.9, 1.1, ease.out);
    lower.visible = t >= T0(5) + 0.25; lower.position.x = -95 * (1 - lowIn);
    upperC.visible = t >= T0(5) + 0.9; upperC.position.x = 95 * (1 - upIn);
    show(lblDecks, t, T0(5) + 1.6, T0(6));
    // S6 hangers drop; S7 posts grow under the top deck
    hangers.forEach(({ m, k }) => growSeg(m, t < T0(6) ? 0 : prog(t, T0(6) + 0.2 + Math.abs(k - NP / 2) * 0.05, 0.6, ease.out)));
    posts.forEach(({ m, k }) => growSeg(m, t < T0(7) ? 0 : prog(t, T0(7) + 0.15 + Math.abs(k - NP / 2) * 0.05, 0.5, ease.out)));

    // S8 the 15-storey yardstick stacks up
    const stOn = t >= T0(8) && t < T0(9);
    stack.forEach((g, f) => { const k = prog(t, T0(8) + 0.15 + f * 0.11, 0.3, ease.back); g.visible = stOn && k > 0.01; g.scale.set(1, Math.max(0.01, k), 1); });
    show(lbl45, t, at(/^45/, T0(8)) ?? T0(8) + 1.0, T0(9));

    // S9 the top deck runs on past the arch and droops; S10 towers grow and lift the ends level
    const towerK = i => prog(t, T0(10) + 0.3 + i * 0.22, 0.9, ease.out);
    const droop = t < T0(9) ? 0 : 0.2 * prog(t, T0(9) + 1.4, 1.6, ease.inOut) * (1 - prog(t, T0(10) + 1.0, 1.4, ease.inOut));
    outer.forEach(o => {
      o.g.rotation.z = o.s < 0 ? droop : -droop;
      o.pieces.forEach((pg, k) => { const tk = T0(9) + 0.3 + k * 0.17; pg.visible = t >= tk; pg.position.y = 4 * (1 - prog(t, tk, 0.35, ease.out)); });
    });
    towers.forEach((tw, i) => { const k = towerK(i % 3); tw.g.visible = t >= T0(10) + 0.3; tw.g.scale.y = Math.max(0.01, k); });
    show(lbl395, t, at(/^395/, T0(9)) ?? T0(9) + 1.6, T0(10));

    // S11 cars rain onto the barge
    const carsOn = t >= T0(11) && t < T0(12);
    barge.visible = carsOn; barge.position.y = Math.sin(t * 2) * 0.12 - 0.5 * prog(t, T0(11) + 0.3, 2.5);
    if (carsOn) {
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = V3(1, 1, 1), pos = V3(0, 0, 0);
      heap.forEach((h, i) => {
        const td = T0(11) + 0.1 + h.t * 2.4, k = clamp((t - td) / 0.45);
        pos.copy(h.p); pos.y += (1 - k * k) * 26; if (k <= 0) pos.y = -50;
        e.set(h.rx, h.ry + (1 - k) * 3, 0); q.setFromEuler(e); m4.compose(pos, q, sc); imBody.setMatrixAt(i, m4); imCab.setMatrixAt(i, m4);
      });
      imBody.instanceMatrix.needsUpdate = true; imCab.instanceMatrix.needsUpdate = true;
    }
    const t3k = at(/^3$|^3,|three/, T0(11)) ?? T0(11) + 0.8, t2k = at(/^2$|^2,|two/, T0(11) + 1.5) ?? T0(11) + 2.6;
    show(lbl3000, t, t3k, t2k - 0.05); show(lblCars, t, t2k, T0(12));

    // S12 steam train crosses the upstream arch
    mp.visible = t >= T0(12) - 0.1 && t < T0(13);
    const lx = -60 + (t - T0(12)) * 14; loco.position.set(lx, MDY, MZ);
    puffs.forEach(p => { const u = (t * 1.1 + p.ph) % 1; p.m.position.set(lx + 2.1 - u * 4, MDY + 3 + u * 4, MZ); p.m.scale.setScalar(0.4 + u * 0.9); });
    lblSE.position.set(loco.position.x - 4, MDY + 7, MZ); show(lblSE, t, T0(12) + 0.5, T0(13));

    // traffic on the finished bridge
    const lowOn = t >= T0(6) + 1;
    lowerTraffic.forEach(c => { c.g.visible = lowOn; if (!lowOn) return; const x = -LDX + 2 + (((c.x0 + c.dir * c.v * t) % 88) + 88) % 88; c.g.position.set(x, LDY, c.lane); c.g.rotation.y = c.dir > 0 ? 0 : Math.PI; });
    lowerWalkers.forEach(w => { w.p.visible = lowOn; const x = -LDX + 1 + (((w.x0 + w.v * t) % 90) + 90) % 90; w.p.position.set(x, LDY + Math.abs(Math.sin(t * 8 + w.x0)) * 0.08, w.z); });
    const upOn = t >= T0(7) + 0.4, fullDeck = t >= T0(10) + 2;
    upperWalkers.forEach(w => {
      const span = fullDeck ? 196 : 86, x = -span / 2 + (((w.x0 + w.v * t) % span) + span) % span;
      w.p.visible = upOn && !(t >= T0(17) && t < T0(18)); w.p.position.set(x, UDY + Math.abs(Math.sin(t * 8 + w.x0)) * 0.08, w.z);
    });
    // light rail: glides across in S13-S14, stops for Gus in S16, then rolls on
    const tramOn = t >= T0(13) - 0.1 && t < T0(17);
    lrt.visible = tramOn || t >= T0(18);
    let tx;
    if (t < T0(16)) tx = lerp(-80, tramStop - 9, clamp((t - T0(13)) / (T0(16) - T0(13)))) ;
    else if (t < T0(17)) tx = lerp(tramStop - 9, tramStop, ease.out(clamp((t - T0(16)) / 0.9)));
    else tx = t < T0(19) ? -60 + (t - T0(18)) * 6 : GUSF.x - 20 + (t - T0(19)) * 11;
    lrt.position.set(tx, UDY + 0.1, 1.0);
    lrt.userData.riders.forEach((r, n) => (r.position.y = 0.9 + (t >= T0(16) + 0.9 && t < T0(17) ? Math.abs(Math.sin(t * 11 + n * 1.3)) * 0.35 : 0)));

    // S15-S16 Gus: tightrope up the arch with a tiny umbrella, then onto the top deck for applause
    let gusOn = false; umb.visible = false;
    if (t >= T0(15) && t < T0(17)) {
      gusOn = true; umb.visible = true;
      if (t < T0(16)) {
        const u = clamp((t - T0(15)) / D(15)), x = lerp(GX0, GX1, u), p = gusPath(x);
        const slope = Math.atan(-2 * TOP_R * x / (XA * XA));
        gus.position.copy(p); gus.rotation.set(Math.sin(t * 5.5) * 0.28, 0, slope * 0.6);
        umb.rotation.x = -Math.sin(t * 5.5) * 0.5; gus.userData.flap(t, false);
      } else {
        const k = prog(t, T0(16), 0.7, ease.out), p0 = gusPath(GX1), p1 = V3(tramStop - 8.2, UDY + 0.05, 2.6);
        gus.position.set(lerp(p0.x, p1.x, k), lerp(p0.y, p1.y, k) + Math.sin(k * Math.PI) * 2.5, lerp(p0.z, p1.z, k));
        const bow = t > T0(16) + 1.3 ? Math.max(0, Math.sin((t - T0(16) - 1.3) * 5)) * 0.55 : 0;
        gus.rotation.set(0, 0.67, -bow); gus.userData.flap(t, k < 0.98);
        umb.rotation.x = 0;
      }
    } else if (t >= T0(19) - 0.05) {
      gusOn = true; const k = prog(t, T0(19) - 0.05, 0.9, ease.out);
      gus.position.set(GUSF.x + lerp(-6, 0, k), GUSF.y + lerp(4, 0, k), GUSF.z + lerp(-3, 0, k));
      gus.rotation.set(0, -0.75 + (k > 0.98 ? Math.sin(t * 2.4) * 0.18 : 0), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    bravo.position.set(tramStop - 12, UDY + 4.6, 1.2); show(bravo, t, T0(16) + 1.0, T0(17));

    // S17 grand finale: opening crowds + bunting, old bridge comes down
    const openOn = t >= T0(17) && t < T0(18);
    opening.forEach((p, i) => { p.visible = openOn; p.position.x = p.userData.x0 + (t - T0(17)) * (1.6 + (i % 4) * 0.4) * (i % 2 ? 1 : -1); p.position.y = UDY + Math.abs(Math.sin(t * 9 + i)) * 0.25; });
    flags.forEach((m, k) => { m.visible = t >= T0(17) && t < T0(19); m.rotation.x = Math.sin(t * 6 + k) * 0.4; });
    show(lbl1886, t, at(/1886/, T0(17)) ?? T0(17) + 1.8, T0(18));

    // S18-S19 titles
    show(title, t, T0(18) + 0.5, T0(19) - 0.1); show(sub, t, T0(18) + 1.0, T0(19) - 0.1);
    next.position.set(GUSF.x + 0.6, GUSF.y + 2.0, GUSF.z + 0.4); show(next, t, T0(19) + 1.0, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir
    // S0 hook: from the water beside a rabelo boat, rocket up the stair corridor between the houses to the cliff top
    .follow(0, (t, u) => {
      const e = ease.inOut(clamp(t / (T0(1) + 0.1))), x = lerp(-28, -92, e), z = lerp(17, 22, e);
      const y = Math.max(lerp(2.2, 33, Math.pow(e, 0.9)), ground(x) + 4.5);
      return { pos: [x, y, z], look: [lerp(x - 16, -106, e), lerp(Math.max(ground(x - 16) + 3, y - 2), UDY + 1, e), lerp(26, 6, e)] };
    }, 58)
    // S1 the flat bridge slides across, low over the water
    .add({ t0: T0(1), from: { pos: [30, 4.2, 9], look: [8, 2.6, 0] }, to: { pos: [-4, 4.8, 7.5], look: [-24, 2.6, 0] }, push: 0, drift: 0.3, ease: ease.linear })
    // S2 alongside a walker zigzagging down the stairs
    .follow(T0(2), (t, u) => { const p = heroWalker.p.position; return { pos: [p.x + lerp(10, 7.5, u), p.y + lerp(5.5, 4.5, u), lerp(24, 22, u)], look: [p.x, p.y + 1.6, p.z] }; })
    // S3 the old suspension bridge jams and sags
    .add({ t0: T0(3), from: { pos: [-22, 8.5, OZ + 13], look: [-6, 5, OZ] }, to: { pos: [-8, 7.5, OZ + 11], look: [6, 5, OZ] }, drift: 0.2 })
    // S4 from the river, the arch sweeps overhead bank to bank
    .add({ t0: T0(4), from: { pos: [-36, 2.5, 26], look: [-10, 12, 0] }, to: { pos: [10, 3.5, 30], look: [8, 14, 0] }, push: 0, drift: 0.15, fov: 56 })
    // S5 vertical crane-up as both decks slide in
    .add({ t0: T0(5), from: { pos: [14, 3, 34], look: [0, 6, 0] }, to: { pos: [10, 32, 40], look: [0, 22, 0] }, push: 0, drift: 0.2, ease: ease.linear })
    // S6 under the arch, between the hangers, boats below
    .add({ t0: T0(6), from: { pos: [-26, 8.5, 12], look: [-6, 9, 0] }, to: { pos: [-8, 9.5, 11], look: [10, 10, 0] }, drift: 0.15 })
    // S7 the top deck lands on the arch's back; walkers cross
    .add({ t0: T0(7), from: { pos: [24, 22, 16], look: [4, 24, 0] }, to: { pos: [10, 28, 13], look: [-8, 26, 0] }, drift: 0.2 })
    // S8 tilt up the 15-storey yardstick
    .add({ t0: T0(8), from: { pos: [14, 4, 42], look: [0, 6, 13] }, to: { pos: [12, 30, 46], look: [0, 22, 12] }, push: 0.05, drift: 0.2, ease: ease.linear })
    // S9-S10 the deck overshoots the arch and droops; towers march up the cliff
    .add({ t0: T0(9), from: { pos: [-36, 31, 30], look: [-70, 21, 0] }, to: { pos: [-52, 33, 26], look: [-80, 20, 0] }, drift: 0.2 })
    // S11 cars rain onto the barge
    .add({ t0: T0(11), from: { pos: [12, 8, 54], look: [-6, 6, 30] }, to: { pos: [4, 12, 50], look: [-6, 8, 30] }, drift: 0.3 })
    // S12 upstream: the railway arch with a steam train
    .follow(T0(12), (t, u) => { const x = loco.position.x; return { pos: [x + lerp(16, 6, u), MDY + lerp(2, 6, u), MZ + lerp(22, 18, u)], look: [x - 4, MDY - lerp(4, 6, u), MZ] }; })
    // S13-S14 track the light rail on the top deck, then drop down to the lower deck traffic and the cafes
    .follow(T0(13), (t, u) => {
      const k = smooth(0.4, 1, u), tx = lrt.position.x;
      return { pos: [lerp(tx + 4, -45, k), lerp(UDY + 5, LDY + 3.5, k), lerp(13, 32, k)], look: [lerp(tx - 6, -24, k), lerp(UDY + 1.2, LDY + 0.5, k), lerp(0, 1, k)] };
    })
    // S15-S16 Gus on the arch, then up to the tram for applause
    .follow(T0(15), (t, u) => {
      const g = gus.position, a = t < T0(16) ? lerp(0.35, 0.1, (t - T0(15)) / D(15)) : lerp(0.2, 0.45, clamp((t - T0(16)) / D(16)));
      const r = t < T0(16) ? 7.5 : 7;
      return { pos: [g.x + Math.sin(a) * r, g.y + (t < T0(16) ? 2.2 : 2.6), g.z + Math.cos(a) * r], look: [g.x - (t < T0(16) ? 0 : 1.5), g.y + 2.6, g.z - 0.5] };
    })
    // S17 opening day, old bridge comes down
    .add({ t0: T0(17), from: { pos: [30, 34, 30], look: [-8, 16, -24] }, to: { pos: [16, 36, 24], look: [-14, 16, -26] }, drift: 0.2 })
    // S18 golden hour: rise up the arch from the river
    .add({ t0: T0(18), from: { pos: [36, 3, 64], look: [0, 14, 0] }, to: { pos: [26, 38, 70], look: [0, 28, 0] }, push: 0, drift: 0.25, ease: ease.linear })
    // S19 moving in on Gus on the railing
    .add({ t0: T0(19), from: { pos: [GUSF.x + 5.2, GUSF.y + 2.4, GUSF.z + 8.4], look: [GUSF.x + 0.4, GUSF.y + 2.5, GUSF.z] }, to: { pos: [GUSF.x + 2.4, GUSF.y + 1.9, GUSF.z + 6.7], look: [GUSF.x + 0.2, GUSF.y + 2.2, GUSF.z] }, push: 0, drift: 0.3, ease: ease.linear });
  dir.punch([at(/172/), T0(5) + 1.6, at(/^45/), at(/^395/), at(/^3$|^3,|three/, T0(11)), T0(16) + 1.0, at(/1886/), T0(18) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // keep labels on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing sanity
  const occ = []; scene.traverse(o => o.isMesh && o.visible && o.geometry && occ.push(o));
  for (const [name, from, to] of [['gus-final', [GUSF.x + 2.9, GUSF.y + 1.9, GUSF.z + 6.6], [GUSF.x, GUSF.y + 0.8, GUSF.z]]])
    if (!kit.isClear(occ, from, to, 2)) console.error('framing blocked:', name);

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(2) + 1.2, T0(3) + 1.0, at(/172/), T0(5) + 1.6, at(/^45/), at(/^395/), at(/^3$|^3,|three/, T0(11)), T0(12) + 0.5, T0(16) + 1.0, at(/1886/), T0(18) + 0.5, T0(19) + 1.0]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tArch + archDur, type: 'ding' }, { t: T0(10) + 1.2, type: 'thud' }, { t: T0(11) + 1.2, type: 'thud' }, { t: T0(16) + 0.7, type: 'thud' }, { t: T0(17) + 2.0, type: 'thud' });

  console.error(`dom luis: ${archMembers.length} arch members, ${houses.length} houses, ${hangers.length} hangers`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
