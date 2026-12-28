// Yerebatan Cistern (Istanbul) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): street level y = 0. The cistern hall is 138 x 65 m, centred on the origin, floor at y = -15,
// 12 rows x 28 columns at 4.9 m spacing, domical brick vaults springing at -6, crown at -3.5, soil lid up to 0.
// North is -z. The city spreads around; the sea is south (+z > 80). Cutaway ("x-ray") shots hide the front
// slab (z 36.5..80) and the hall's front wall, so the hall shows in section from the +z side.
// Aqueduct + forest hills far north (z < -330).
import { sm, stdMat, instanced, reinstance, makeDirector, hudP, liveLabel, stoneTex, brickTex, groundTex, cobbleTex, plankTex,
  streakTex, hipRoofGeo, capitalGeo, vaultGeo, medusaBlock } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences, DUR = timing.duration, N = S.length;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < N ? T0(b + 1) : 1e9);
  const uS = (t, a, b = a) => clamp((t - T0(a)) / ((b + 1 < N ? T0(b + 1) : DUR) - T0(a)));
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after, fb) => { const w = W.find(w => w.s >= after - 0.05 && w.s < after + 7 && re.test(w.w)); return w ? w.s : fb; };
  const R = rng(532);

  // key word times
  const wSiege = at(/siege/i, 0, 2.5), wDrought = at(/drought/i, 0, 3.6);
  const wPond = at(/pond/i, T0(1), T0(1) + 1.5);
  const wSink = at(/sink/i, T0(2), T0(2) + 2.6);
  const wDust = at(/dust/i, T0(3), T0(3) + 1.2), wJunk = at(/junk/i, T0(3), T0(3) + 2.4);
  const wSpoil = at(/spoil/i, T0(4), T0(4) + 2.4);
  const wUnder = at(/underground/i, T0(5), T0(5) + 2.4);
  const w140 = at(/hundred|140/i, T0(6), T0(6) + 1.3), w65 = at(/sixty|65/i, T0(6), T0(6) + 2.8);
  const w80k = at(/eighty|80/i, T0(7), T0(7) + 1.0), w30 = at(/thirty|30/i, T0(7), T0(7) + 3.0);
  const wSupport = at(/support/i, T0(8), T0(8) + 1.6), w336 = at(/three|336/i, T0(8) + 1, T0(8) + 2.2), w12 = at(/twelve|12/i, T0(8) + 2, T0(8) + 3.6);
  const wRecycle = at(/recycl/i, T0(9), T0(9) + 1.8), wMatch = at(/match/i, T0(9), T0(9) + 3.6);
  const wMedusa = at(/medusa/i, T0(10), T0(10) + 1.4), wSide = at(/sideways/i, T0(10), T0(10) + 2.4), wUpside = at(/upside/i, T0(10), T0(10) + 3.0), wKnows = at(/nobody/i, T0(10), T0(10) + 3.8);
  const wStone = at(/stone/i, T0(11), T0(11) + 1.4), wGlasses = at(/sunglasses/i, T0(11), T0(11) + 2.6), wColumn = at(/column/i, T0(11) + 2, T0(11) + 4.6);
  const w4 = at(/four|^4/i, T0(12), T0(12) + 1.8), wMortar = at(/mortar/i, T0(12), T0(12) + 3.6);
  const wAqua = at(/aqueduct/i, T0(13), T0(13) + 1.6), wForest = at(/forest/i, T0(13), T0(13) + 3.0);
  const wForgot = at(/forgot/i, T0(14), T0(14) + 0.6), wBucket = at(/bucket/i, T0(14), T0(14) + 2.6);
  const wFish = at(/fish/i, T0(15), T0(15) + 2.4);
  const w1500 = at(/fifteen|1500/i, T0(16), T0(16) + 0.8), wGlow = at(/glow/i, T0(16), T0(16) + 3.0);
  const wName = at(/yereb|yeh|cistern/i, T0(17), T0(17) + 2.0);

  // ---------------- dimensions ----------------
  const HX = 69, HZ = 32.5, WT = 4, FL = -15, SPR = -6, CROWN = -3.5, YB = -31;
  const NX = 28, NZ = 12, SP = 4.9;
  const colX = i => -(NX - 1) * SP / 2 + i * SP, colZ = j => -(NZ - 1) * SP / 2 + j * SP;
  const WL_TODAY = -14.7;
  const MED = [{ i: 0, j: 6, roll: Math.PI / 2, name: 'SIDEWAYS' }, { i: 0, j: 5, roll: Math.PI, name: 'UPSIDE DOWN' }];
  const isMed = (i, j) => MED.some(m => m.i === i && m.j === j);
  const BONK = { x: colX(1), z: colZ(6) };   // the column Gus walks into
  const WALK_Y = -13.0;
  const POND = { x: 0, z: 8, w: 36, d: 24 };
  const AQ = { x: -120, z0: -700, z1: -330, h: 24 };
  const BH = [{ x: -52, z: 24 }, { x: -42, z: 24 }, { x: -32, z: 24 }];   // bucket houses on the lid

  // ---------------- materials / textures ----------------
  const sTex = stoneTex(), bTex = brickTex(), gTex = groundTex(), cTex = cobbleTex(), pTex = plankTex();
  const soilMat = stdMat(0x8d6b4a, { map: gTex }); gTex.repeat.set(6, 2);
  const groundTopTex = cTex.clone(); groundTopTex.needsUpdate = true; groundTopTex.repeat.set(160, 160);
  const groundTop = stdMat(0xd9cdb6, { map: groundTopTex });
  const wallTex = bTex.clone(); wallTex.needsUpdate = true; wallTex.repeat.set(30, 3);
  const wallMat = stdMat(0xd2a884, { map: wallTex });
  const lidMat = stdMat(0x9c7a58, { map: gTex, transparent: true, opacity: 1 });
  const vaultTex = bTex.clone(); vaultTex.needsUpdate = true; vaultTex.repeat.set(4, 2);
  const vaultMat = stdMat(0xe0b48c, { map: vaultTex, side: THREE.DoubleSide, transparent: true, opacity: 1 });
  const colTex = sTex.clone(); colTex.needsUpdate = true; colTex.repeat.set(1, 3);
  const shaftMat = stdMat(0xffffff, { map: colTex, roughness: 0.6 });
  const capMat = stdMat(0xffffff, { map: sTex, roughness: 0.7 });
  const mirShaftMat = stdMat(0x9a8a78, { map: colTex, side: THREE.DoubleSide });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffb35a, fog: false });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const wTex = streakTex(21, { base: '#2c6f86', streak: 'rgba(200,240,255,0.55)', dark: 'rgba(10,40,60,0.5)', n: 120, len: 26, horiz: true }); wTex.repeat.set(10, 6);
  const waterMat = new THREE.MeshStandardMaterial({ map: wTex, color: 0xffffff, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.62, emissive: 0x0c3a4a, emissiveIntensity: 0.5, depthWrite: false });

  // ---------------- ground / diorama ----------------
  const xrayHide = [], xrayShow = [];
  const blk = (x0, x1, z0, z1, y0, y1, m) => kit.box(scene, [x1 - x0, y1 - y0, z1 - z0], 0, [(x0 + x1) / 2, y0, (z0 + z1) / 2], { material: m });
  blk(-420, 420, -760, -HZ - WT, YB, 0, soilMat);                 // back
  blk(-420, -HX - WT, -HZ - WT, HZ + WT, YB, 0, soilMat);          // sides
  blk(HX + WT, 420, -HZ - WT, HZ + WT, YB, 0, soilMat);
  const underHall = blk(-HX - WT, HX + WT, -HZ - WT, HZ + WT, YB, FL, soilMat);
  const front = blk(-420, 420, HZ + WT, 80, YB, 0, soilMat); xrayHide.push(front);
  const lid = blk(-HX - WT, HX + WT, -HZ - WT, HZ + WT, CROWN, 0, lidMat); lid.castShadow = false;
  const gp = (x0, x1, z0, z1) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), groundTop); p.rotation.x = -Math.PI / 2; p.position.set((x0 + x1) / 2, 0.02, (z0 + z1) / 2); p.receiveShadow = true; scene.add(p); return p; };
  gp(-420, 420, -760, HZ + WT);
  xrayHide.push(gp(-420, 420, HZ + WT, 80));
  // far land, table under the diorama, sea
  const far = new THREE.Mesh(new THREE.PlaneGeometry(4000, 3000), stdMat(0x9bb07a)); far.rotation.x = -Math.PI / 2; far.position.set(0, -0.1, -2200); scene.add(far);
  const table = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), stdMat(0x3b2f26)); table.rotation.x = -Math.PI / 2; table.position.y = YB - 0.1; scene.add(table);
  const seaTex = streakTex(31, { base: '#3f8fb8', streak: 'rgba(235,248,255,0.7)', n: 90, len: 30, horiz: true }); seaTex.repeat.set(40, 30);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(2400, 1400), stdMat(0xffffff, { map: seaTex, roughness: 0.3 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -1.2, 780); scene.add(sea); xrayHide.push(sea);
  const quay = kit.box(scene, [840, 1.0, 3], 0xbdb3a2, [0, -0.6, 79]); xrayHide.push(quay);

  // ---------------- city: instanced houses ----------------
  const hipGeo = hipRoofGeo(), ubox = new THREE.BoxGeometry(1, 1, 1); ubox.translate(0, 0.5, 0);
  const wallCols = [0xf1e6d2, 0xe9d6b8, 0xf4efe6, 0xe2c9a6, 0xd9b99b, 0xefe0c8, 0xc9d3d6];
  const roofCols = [0xb5523b, 0xc0643f, 0xa94a36, 0x9c5a3c, 0xc87a4a];
  const freeCell = (x, z) => {
    if (Math.abs(x) < 30 && z > -22 && z < HZ + WT) return false;                 // plaza over the hall
    if (Math.hypot(x - 150, z + 150) < 46) return false;                           // domed landmark
    if (Math.abs(x - AQ.x) < 10 && z < -300) return false;
    if (x > -62 && x < -24 && z > 8 && z < HZ + WT + 2) return false;               // keep the bucket houses in view
    if (Math.abs(((x + 400) % 54) - 27) > 23.5) return false;                      // N-S streets
    if (Math.abs(((z + 800) % 45) - 22.5) > 19.5) return false;                    // E-W streets
    return true;
  };
  const hw = [[], []], hr = [[], []];   // [main, frontSlab]
  for (let x = -300; x < 300; x += 8.6) for (let z = -330; z < 76; z += 8.6) {
    const jx = x + (R() - 0.5) * 1.6, jz = z + (R() - 0.5) * 1.6;
    if (!freeCell(jx, jz) || R() < 0.12) continue;
    const k = jz > HZ - 1 ? 1 : 0;
    if (k === 1 && jz > 74) continue;
    const w = 5.5 + R() * 2.2, d = 5.5 + R() * 2.2, h = 4 + Math.floor(R() * 3) * 3 + R(), ry = (R() - 0.5) * 0.08;
    hw[k].push({ p: [jx, 0, jz], s: [w, h, d], r: ry, c: wallCols[Math.floor(R() * wallCols.length)] });
    hr[k].push({ p: [jx, h, jz], s: [w * 1.12, 1.6 + R() * 0.8, d * 1.12], r: ry, c: roofCols[Math.floor(R() * roofCols.length)] });
  }
  const winTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#5b5148'; for (const [x, y] of [[10, 12], [38, 12], [10, 38], [38, 38]]) g.fillRect(x, y, 14, 16); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const houseMat = stdMat(0xffffff, { map: winTex }), roofMat = stdMat(0xffffff, { flat: true });
  for (let k = 0; k < 2; k++) {
    const a = instanced(scene, ubox, houseMat, hw[k]), b = instanced(scene, hipGeo, roofMat, hr[k]);
    if (k === 1) xrayHide.push(a, b);
  }
  // domed landmark (location only), a few trees, a fountain-less plaza with a kiosk
  { const g = new THREE.Group(); g.position.set(150, 0, -150); scene.add(g);
    kit.box(g, [70, 18, 70], 0xe7c9a2, [0, 0, 0]);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(22, 22, 8, 32), kit.mat(0xe2c09a)); drum.position.y = 22; drum.castShadow = true; g.add(drum);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(22, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x8a9aa6)); dome.position.y = 26; dome.castShadow = true; g.add(dome);
    for (const [x, z] of [[-35, -35], [35, -35], [-35, 35], [35, 35]]) kit.box(g, [12, 24, 12], 0xdcbf98, [x, 0, z]);
  }
  for (let n = 0; n < 60; n++) { const x = -280 + R() * 560, z = -320 + R() * 380; if (freeCell(x, z)) continue; if (Math.abs(x) < 30 && z > -22) continue; kit.tree(scene, [x, 0, z], 1.4 + R()); }
  const kiosk = new THREE.Group(); kiosk.position.set(24, 0, 27); scene.add(kiosk);
  kit.box(kiosk, [6, 4, 5], 0xe9dcc4, [0, 0, 0]); kit.box(kiosk, [6.6, 0.5, 5.6], 0x8a5a3c, [0, 4, 0]); kit.box(kiosk, [1.6, 2.6, 0.1], 0x4a3626, [0, 0, 2.52]);
  // parapet along the plaza's front edge (Gus perches here at the end)
  const parapet = kit.box(scene, [40, 0.9, 0.7], 0xcdbd9f, [8, 0, HZ + WT - 0.45]);

  // people on the streets (walk along E-W streets)
  const walkers = [];
  for (let n = 0; n < 110; n++) {
    const zz = -800 + 45 * Math.round((-330 + R() * 400 + 800) / 45) - 22.5 + 22.5 + (R() - 0.5) * 3;
    const p = kit.person(scene, [0, 0, zz], 1);
    walkers.push({ p, x0: -260 + R() * 520, v: (R() < 0.5 ? -1 : 1) * (1.2 + R() * 0.6), ph: R() * 6, front: zz > HZ + WT });
  }
  // people crossing the plaza above the hall
  for (let n = 0; n < 16; n++) { const zz = 21 + R() * 11; const p = kit.person(scene, [0, 0, zz], 1); walkers.push({ p, x0: R() * 46, v: (R() < 0.5 ? -1 : 1) * (1.3 + R() * 0.5), ph: R() * 6, front: false, plaza: true }); }
  // boats
  const boats = [];
  for (let n = 0; n < 14; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [9, 1.6, 3], n % 3 ? 0x7a4a2c : 0x2f5d7c, [0, -0.4, 0]);
    const sail = new THREE.Mesh(new THREE.ConeGeometry(2.6, 7, 3), kit.mat(0xf6efe0)); sail.position.set(0, 4.5, 0); sail.scale.z = 0.15; sail.castShadow = true; g.add(sail);
    boats.push({ g, x0: -400 + R() * 800, z: 110 + R() * 320, v: (R() < 0.5 ? -1 : 1) * (3 + R() * 3), ph: R() * 6 });
    xrayHide.push(g);
  }

  // ---------------- the naive pond (S1-S4) ----------------
  const pond = new THREE.Group(); pond.position.set(POND.x, 0, POND.z); scene.add(pond);
  const rimC = 0xcfc2a8;
  kit.box(pond, [POND.w + 2, 1.3, 1], rimC, [0, 0, POND.d / 2 + 0.5]); kit.box(pond, [POND.w + 2, 1.3, 1], rimC, [0, 0, -POND.d / 2 - 0.5]);
  kit.box(pond, [1, 1.3, POND.d], rimC, [POND.w / 2 + 0.5, 0, 0]); kit.box(pond, [1, 1.3, POND.d], rimC, [-POND.w / 2 - 0.5, 0, 0]);
  kit.box(pond, [POND.w, 0.1, POND.d], 0x6f6655, [0, 0.02, 0]);
  const pTexW = streakTex(41, { base: '#4f9cc4', streak: 'rgba(240,250,255,0.8)', n: 90, len: 22, horiz: true }); pTexW.repeat.set(3, 2);
  const pondMat = stdMat(0xffffff, { map: pTexW, roughness: 0.25 });
  const pondW = new THREE.Mesh(ubox, pondMat); pondW.scale.set(POND.w, 1, POND.d); pondW.position.y = 0.1; pondW.receiveShadow = true; pond.add(pondW);
  const bathMark = new THREE.Group(); pond.add(bathMark);
  for (const s of [-1, 1]) { kit.box(bathMark, [POND.w, 0.14, 0.12], 0xf3ead6, [0, 1.0, s * (POND.d / 2 - 0.06)]); kit.box(bathMark, [0.12, 0.14, POND.d], 0xf3ead6, [s * (POND.w / 2 - 0.06), 1.0, 0]); }
  const steam = instanced(pond, new THREE.BoxGeometry(0.6, 0.6, 0.6), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }),
    Array.from({ length: 70 }, () => ({ p: [(R() - 0.5) * POND.w * 0.9, 0, (R() - 0.5) * POND.d * 0.9], s: [1, 1, 1], ph: R() })), { cast: false });
  const debris = instanced(pond, new THREE.BoxGeometry(0.9, 0.12, 0.6), stdMat(0xffffff), Array.from({ length: 60 }, (_, k) => ({ p: [(R() - 0.5) * POND.w * 0.9, 0, (R() - 0.5) * POND.d * 0.9], s: [1, 1, 1], c: [0x7a9a3a, 0xa8742c, 0x6b4a2a, 0xc9b26a, 0x8a3a2a][k % 5], ph: R(), sp: R() * 6 })), { cast: true });
  const pondPeople = [];
  for (let n = 0; n < 14; n++) {
    const a = (n / 14) * Math.PI * 2, rx = POND.w / 2 + 2.2, rz = POND.d / 2 + 2.2;
    const g = new THREE.Group(); g.position.set(Math.cos(a) * rx, 0, Math.sin(a) * rz); pond.add(g);
    kit.person(g, [0, 0, 0], 1);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.35, 8), kit.mat(0x8a6a3a)); b.position.set(0.35, 0.75, 0); g.add(b);
    pondPeople.push({ g, a, ph: R() * 6 });
  }
  const spoiler = new THREE.Group(); pond.add(spoiler); kit.person(spoiler, [0, 0, 0], 1);
  const muckB = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.45, 8), kit.mat(0x5a4a3a)); muckB.position.set(0.4, 1.2, 0); spoiler.add(muckB);
  const muck = instanced(pond, new THREE.SphereGeometry(0.22, 6, 4), stdMat(0x4a3a22), Array.from({ length: 24 }, () => ({ p: [0, 0, 0], s: [1, 1, 1], ph: R(), dx: (R() - 0.5) * 1.5, dz: (R() - 0.5) * 1.5 })), { cast: false });

  // ---------------- the hall ----------------
  const hall = new THREE.Group(); scene.add(hall);
  kit.box(hall, [2 * HX, 0.05, 2 * HZ], 0, [0, FL, 0], { material: stdMat(0xb8a48a, { map: gTex }) });
  // walls (front wall hidden in cutaways)
  const wallBox = (x0, x1, z0, z1) => kit.box(hall, [x1 - x0, CROWN - FL, z1 - z0], 0, [(x0 + x1) / 2, FL, (z0 + z1) / 2], { material: wallMat });
  wallBox(-HX - WT, HX + WT, -HZ - WT, -HZ); wallBox(-HX - WT, -HX, -HZ, HZ + WT); wallBox(HX, HX + WT, -HZ, HZ + WT);
  const frontWall = wallBox(-HX, HX, HZ, HZ + WT);
  // mortar coat on the inner face of the west wall (S12)
  const secTex = bTex.clone(); secTex.needsUpdate = true; secTex.repeat.set(1, 4);
  const wallSection = kit.box(hall, [WT, CROWN - FL, 0.08], 0, [-HX - WT / 2, FL, HZ + WT + 0.05], { material: stdMat(0xf0c09a, { map: secTex }) });
  const mortar = kit.box(hall, [0.35, CROWN - FL, 2 * HZ], 0xe58a6a, [-HX + 0.18, FL, 0], { unique: true }); mortar.visible = false;
  const mortarCut = kit.box(hall, [0.45, CROWN - FL, 0.3], 0xe58a6a, [-HX + 0.22, FL, HZ + 3.8], { unique: true }); mortarCut.visible = false;
  const drops = instanced(hall, new THREE.SphereGeometry(0.22, 6, 4), stdMat(0x7fd0ff, { emissive: 0x2a8fd0, ei: 0.5 }), Array.from({ length: 40 }, () => ({ p: [0, (R() * 6) - 14, HZ - R() * 10], s: [1, 1, 1], ph: R() })), { cast: false });
  drops.visible = false;
  // flat ceiling sheet that sags (S8)
  const sheetGeo = new THREE.PlaneGeometry(2 * HX, 2 * HZ, 40, 20); sheetGeo.rotateX(Math.PI / 2);
  const sheetTex = bTex.clone(); sheetTex.needsUpdate = true; sheetTex.repeat.set(30, 14);
  const sheet = new THREE.Mesh(sheetGeo, stdMat(0xd9b08a, { map: sheetTex, side: THREE.DoubleSide })); sheet.position.y = CROWN - 0.02; hall.add(sheet);
  const sheetBase = sheetGeo.attributes.position.array.slice();
  const cracks = [];
  for (let k = 0; k < 9; k++) { const c = kit.box(hall, [8 + R() * 10, 0.08, 0.25], 0x2a1a10, [(R() - 0.5) * 70, CROWN - 0.1, (R() - 0.5) * 34], { unique: true }); c.rotation.y = R() * 3; c.visible = false; cracks.push(c); }
  const dust = instanced(hall, new THREE.BoxGeometry(0.18, 0.18, 0.18), new THREE.MeshBasicMaterial({ color: 0xd8c3a0 }), Array.from({ length: 160 }, () => ({ p: [(R() - 0.5) * 80, 0, (R() - 0.5) * 40], s: [1, 1, 1], ph: R() })), { cast: false });
  dust.visible = false;
  // vault shells, one per bay
  const bx = [-HX, ...Array.from({ length: NX }, (_, i) => colX(i)), HX], bz = [-HZ, ...Array.from({ length: NZ }, (_, j) => colZ(j)), HZ];
  const vItems = [];
  for (let a = 0; a < bx.length - 1; a++) for (let b = 0; b < bz.length - 1; b++) {
    const ax = (bx[a + 1] - bx[a]) / 2, az = (bz[b + 1] - bz[b]) / 2;
    vItems.push({ p: [(bx[a] + bx[a + 1]) / 2, SPR, (bz[b] + bz[b + 1]) / 2], s: [ax * Math.SQRT2, CROWN - SPR, az * Math.SQRT2], a, b });
  }
  const vaults = instanced(hall, vaultGeo(), vaultMat, vItems, { cast: false });
  // columns: base, shaft, capital (instanced) with mismatched colours
  const shaftCols = [0xf2ede4, 0xe8e2d6, 0xeadccf, 0xd9c2b0, 0xc4c6c2, 0xb4bfb2, 0xd8c7a2, 0xa9abb0, 0xf0e8dc, 0xe4d4c4];
  const capCols = [0xeee6d8, 0xd9cdb8, 0xcfd2cc, 0xe2cdb0, 0xbfb6a8];
  const colItems = [];
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
    if (isMed(i, j)) continue;
    const odd = R();
    colItems.push({ i, j, x: colX(i), z: colZ(j), rad: 0.85 + R() * 0.3, c: shaftCols[Math.floor(R() * shaftCols.length)], cc: capCols[Math.floor(R() * capCols.length)], tall: odd < 0.15 ? 0.6 : 1.0 });
  }
  const SH0 = FL + 0.6, SHH = 7.4;    // shaft from -14.4 to -7.0, capital -7.0..-6.0
  const shaftGeo = new THREE.CylinderGeometry(0.42, 0.47, 1, 10); shaftGeo.translate(0, 0.5, 0);
  const baseGeo = new THREE.BoxGeometry(1.05, 0.6, 1.05); baseGeo.translate(0, 0.3, 0);
  const shafts = instanced(hall, shaftGeo, shaftMat, colItems.map(o => ({ p: [o.x, SH0, o.z], s: [o.rad, SHH, o.rad], c: o.c })));
  const bases = instanced(hall, baseGeo, capMat, colItems.map(o => ({ p: [o.x, FL, o.z], s: [1, 1, 1], c: o.cc })));
  const caps = instanced(hall, capitalGeo(), capMat, colItems.map(o => ({ p: [o.x, SH0 + SHH, o.z], s: [1.25, 1, 1.25], c: o.cc })));
  // Medusa columns (bases on carved heads)
  const medusas = MED.map(m => {
    const g = new THREE.Group(); g.position.set(colX(m.i), FL, colZ(m.j)); hall.add(g);
    const b = medusaBlock(kit, g, m.roll);
    const sh = new THREE.Mesh(shaftGeo, stdMat(0xe6dccb, { map: colTex })); sh.position.y = 1.5; sh.scale.set(1, SHH + 0.6 - 1.5, 1); sh.castShadow = true; g.add(sh);
    const cp = new THREE.Mesh(capitalGeo(), stdMat(0xd9cdb8, { map: sTex })); cp.position.y = SHH + 0.6; cp.scale.set(1.25, 1, 1.25); g.add(cp);
    return { ...m, g, b };
  });
  // lamps at the column bases + glow reflections on the water (today)
  const lampItems = colItems.map(o => ({ p: [o.x + 0.62, WL_TODAY + 0.25, o.z], s: [1, 1, 1] }));
  const lamps = instanced(hall, new THREE.BoxGeometry(0.25, 0.25, 0.25), lampMat, lampItems, { cast: false, recv: false });
  const glowGeo = new THREE.CircleGeometry(1, 16); glowGeo.rotateX(-Math.PI / 2);
  const glows = instanced(hall, glowGeo, glowMat, colItems.map(o => ({ p: [o.x + 0.6, WL_TODAY + 0.03, o.z], s: [1.1, 1, 0.6], ph: R() * 6 })), { cast: false, recv: false });
  // mirrored columns under the water surface (interior shots)
  const mirror = new THREE.Group(); hall.add(mirror);
  const mShafts = instanced(mirror, shaftGeo, mirShaftMat, colItems.map(o => ({ p: [o.x, SH0, o.z], s: [o.rad, SHH, o.rad], c: o.c })), { cast: false, recv: false });
  const mCaps = instanced(mirror, capitalGeo(), mirShaftMat, colItems.map(o => ({ p: [o.x, SH0 + SHH, o.z], s: [1.25, 1, 1.25] })), { cast: false, recv: false });
  const mLamps = instanced(mirror, new THREE.BoxGeometry(0.25, 0.6, 0.25), lampMat, lampItems, { cast: false, recv: false });
  // water body (box from the floor up to the level)
  const water = new THREE.Mesh(ubox, waterMat); water.scale.set(2 * HX, 1, 2 * HZ); water.position.y = FL; water.renderOrder = 2; hall.add(water);
  // walkways (along x at z = 0, a cross walk at x = 0) + platform at the Medusa end
  const walkMat = stdMat(0xffffff, { map: pTex });
  const walk = new THREE.Group(); hall.add(walk);
  const deck = (x0, x1, z0, z1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.25, z1 - z0), walkMat); m.position.set((x0 + x1) / 2, WALK_Y - 0.125, (z0 + z1) / 2); m.receiveShadow = true; m.castShadow = true; walk.add(m); return m; };
  deck(-58.5, 62, -1.2, 1.2); deck(-1.2, 1.2, -29, 29); deck(-63.1, -58.5, -3.9, 3.9);
  const railItems = [];
  for (let x = -58; x < 62; x += 2.45) for (const s of [-1, 1]) { if (Math.abs(x) < 1.4 || (s < 0 && x < -38)) continue; railItems.push({ p: [x, WALK_Y, s * 1.15], s: [0.07, 1.0, 0.07] }); }
  for (let z = -28.5; z < 29; z += 2.45) for (const s of [-1, 1]) { if (Math.abs(z) < 1.4) continue; railItems.push({ p: [s * 1.15, WALK_Y, z], s: [0.07, 1.0, 0.07] }); }
  for (let z = -3.8; z <= 3.8; z += 1.9) railItems.push({ p: [-63.0, WALK_Y, z], s: [0.07, 1.0, 0.07] });
  instanced(walk, ubox, stdMat(0x3a2a1c), railItems, { cast: false });
  kit.box(walk, [120.5, 0.08, 0.1], 0x5a3a22, [1.75, WALK_Y + 0.95, 1.15]); kit.box(walk, [100, 0.08, 0.1], 0x5a3a22, [12, WALK_Y + 0.95, -1.15]); for (const s of [-1, 1]) { kit.box(walk, [0.1, 0.08, 57.5], 0x5a3a22, [s * 1.15, WALK_Y + 0.95, 0]); }
  kit.box(walk, [0.1, 0.08, 7.8], 0x5a3a22, [-63.0, WALK_Y + 0.95, 0]);
  // visitors on the walkways (S16)
  const visitors = [];
  for (let n = 0; n < 26; n++) {
    const p = kit.person(walk, [0, WALK_Y, 0], 1);
    visitors.push({ p, along: n < 18, off: R() * 100, v: (n % 2 ? 1 : -1) * (0.9 + R() * 0.4), side: n % 2 ? 0.45 : -0.45 });
  }
  // interior moving lights
  const iLights = [0, 1, 2, 3].map(k => { const l = new THREE.PointLight(k % 2 ? 0xffb066 : 0xffd29a, 0, 40, 1.3); scene.add(l); return l; });
  const spot = new THREE.SpotLight(0xffe0b0, 0, 30, 0.35, 0.5, 1.2); scene.add(spot, spot.target);

  // dimension rods + labels in 3D (S6)
  const dimMat = kit.mat(0xffd84a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.8 });
  const dimL = kit.rod(scene, [-HX, FL - 1.5, HZ + WT + 1], [HX, FL - 1.5, HZ + WT + 1], 0.45, 0, { material: dimMat });
  const dimWall = kit.rod(scene, [-HX - WT, -9.5, HZ + WT + 0.3], [-HX, -9.5, HZ + WT + 0.3], 0.3, 0, { material: dimMat });
  const dimW = kit.rod(scene, [HX + WT + 1, FL - 1.5, HZ], [HX + WT + 1, FL - 1.5, -HZ], 0.45, 0, { material: dimMat });
  // buckets + ropes (S14-S15)
  const bHouses = BH.map((b, n) => {
    const g = new THREE.Group(); g.position.set(b.x, 0, b.z); scene.add(g);
    const H = 5.2;
    kit.box(g, [7, 0.3, 7], 0x9a8466, [0, 0, 0]);
    kit.box(g, [7, H, 0.3], 0xefe2c8, [0, 0, -3.35]); kit.box(g, [0.3, H, 7], 0xefe2c8, [-3.35, 0, 0]); kit.box(g, [0.3, H, 7], 0xefe2c8, [3.35, 0, 0]);
    const fw = kit.box(g, [7, H, 0.3], 0xefe2c8, [0, 0, 3.35]);
    const rf = new THREE.Mesh(hipGeo, kit.mat(roofCols[n % 5])); rf.scale.set(7.8, 2, 7.8); rf.position.y = H; rf.castShadow = true; g.add(rf);
    kit.box(g, [1.2, 0.32, 1.2], 0x1a1410, [0.6, 0.01, 0.6]);   // hole in the floor
    const who = kit.person(g, [-0.6, 0.3, 0.9], 1);
    const rope = kit.rod(g, [0.6, 3.2, 0.6], [0.6, 2.2, 0.6], 0.05, 0x6a5232);
    const bucket = new THREE.Group(); g.add(bucket);
    const bk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.6, 10), kit.mat(0x8a6236)); bk.castShadow = true; bucket.add(bk);
    kit.box(bucket, [0.9, 0.05, 0.05], 0x333333, [0, 0.4, 0]);
    return { ...b, g, fw, who, rope, bucket };
  });
  const fish = new THREE.Group(); bHouses[1].bucket.add(fish);
  { const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), kit.mat(0xc9d3dc, { roughness: 0.3, metalness: 0.4 })); body.scale.set(1.6, 0.7, 0.45); fish.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.35, 4), kit.mat(0xf2a03a)); tail.rotation.z = Math.PI / 2; tail.position.x = -0.6; fish.add(tail);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), kit.mat(0x111111)); eye.position.set(0.32, 0.06, 0.12); fish.add(eye); fish.userData.tail = tail; }
  fish.position.y = 0.55; fish.visible = false;
  const splashes = bHouses.map(() => { const s = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.12, 5, 20), new THREE.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.8 })); s.rotation.x = Math.PI / 2; s.visible = false; scene.add(s); return s; });

  // ---------------- aqueduct + forest hills (S13) ----------------
  const aq = new THREE.Group(); scene.add(aq);
  const aqMat = stdMat(0xd9c3a0, { map: sTex });
  const piers = [], arches = [];
  for (let z = AQ.z0; z <= AQ.z1; z += 12) {
    piers.push({ p: [AQ.x, 0, z], s: [3.2, AQ.h * 0.55, 4.2] });
    piers.push({ p: [AQ.x, AQ.h * 0.6, z], s: [2.4, AQ.h * 0.33, 3.4] });
    if (z + 12 <= AQ.z1) {
      arches.push({ p: [AQ.x, AQ.h * 0.55, z + 6], s: [1, 1, 1], r: Math.PI / 2 });
      arches.push({ p: [AQ.x, AQ.h * 0.93, z + 6], s: [1, 1, 1], r: Math.PI / 2 });
    }
  }
  instanced(aq, ubox, aqMat, piers);
  const archGeo = new THREE.TorusGeometry(4.6, 1.0, 5, 12, Math.PI); archGeo.scale(1, 1, 2.4);
  const archInst = instanced(aq, archGeo, aqMat, arches.map(a => ({ ...a, p: [a.p[0], a.p[1] - 4.4, a.p[2]] })));
  kit.box(aq, [3.6, 1.6, AQ.z1 - AQ.z0 + 4], 0xcdb48e, [AQ.x, AQ.h, (AQ.z0 + AQ.z1) / 2], { material: aqMat });
  const aqTex = streakTex(51, { base: '#4fa3d0', streak: 'rgba(235,250,255,0.85)', n: 80, len: 36 }); aqTex.repeat.set(1, 60);
  const aqWater = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.3, AQ.z1 - AQ.z0 + 4), stdMat(0xffffff, { map: aqTex, roughness: 0.25, emissive: 0x1a5070, ei: 0.4 })); aqWater.position.set(AQ.x, AQ.h + 1.65, (AQ.z0 + AQ.z1) / 2); aq.add(aqWater);
  for (const s of [-1, 1]) kit.box(aq, [0.5, 1.0, AQ.z1 - AQ.z0 + 4], 0xbfa47c, [AQ.x + s * 1.55, AQ.h + 1.6, (AQ.z0 + AQ.z1) / 2]);
  const hills = [];
  for (let n = 0; n < 16; n++) { const h = new THREE.Mesh(new THREE.IcosahedronGeometry(60 + R() * 60, 1), stdMat(0x7fa35a, { flat: true })); h.scale.y = 0.35; h.position.set(-420 + R() * 640, -6, -820 - R() * 300); h.receiveShadow = true; scene.add(h); hills.push(h); }
  const fTrees = [];
  for (let n = 0; n < 900; n++) { const x = -360 + R() * 520, z = -700 - R() * 280; if (Math.abs(x - AQ.x) < 7 && z > AQ.z0 - 5) continue; fTrees.push({ p: [x, 0, z], s: [2.2 + R() * 1.5, 7 + R() * 6, 2.2 + R() * 1.5], c: [0x4f8a45, 0x5f9a4c, 0x447a3c, 0x6fa356][n % 4] }); }
  const coneGeo = new THREE.ConeGeometry(1, 1, 6); coneGeo.translate(0, 0.5, 0);
  instanced(scene, coneGeo, stdMat(0xffffff, { flat: true }), fTrees);
  for (let n = 0; n < 140; n++) { const z = AQ.z0 + 10 + R() * 340, x = AQ.x + (R() < 0.5 ? -1 : 1) * (10 + R() * 60); kit.tree(scene, [x, 0, z], 1.8 + R() * 1.2); }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.65); gus.visible = false;
  const shades = new THREE.Group(); gus.add(shades);
  { const m = new THREE.MeshStandardMaterial({ color: 0x0b0b0e, roughness: 0.15, metalness: 0.6 });
    for (const s of [1, -1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 0.2), m); l.position.set(0.9, 1.29, 0.17 * s); shades.add(l); }
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.16), m); br.position.set(0.93, 1.31, 0); shades.add(br);
    for (const s of [1, -1]) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.03), m); a.position.set(0.75, 1.32, 0.27 * s); shades.add(a); } }
  const stars = [0, 1, 2, 3].map(() => { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), new THREE.MeshBasicMaterial({ color: 0xffd84a })); s.visible = false; scene.add(s); return s; });

  // ---------------- HUD overlays ----------------
  const hud = [];
  const L = (text, sy, t0, t1, o = {}) => { const s = o.bubble ? kit.bubble(scene, text, [0, 0, 0], 1) : kit.label(scene, text, [0, 0, 0], 1, { color: o.color ?? '#ffffff' }); s.visible = false; const e = { s, sy, sx: o.sx ?? 0, t0, t1, frac: o.frac ?? 0.042 }; hud.push(e); return e; };
  const TOPY = 0.62, LOWY = 0.44;
  L('SIEGES', TOPY, wSiege - 0.1, T0(1), { color: '#ffd25a' });
  L('+ DROUGHTS', LOWY, wDrought - 0.1, T0(1), { color: '#ffd25a' });
  L('OPEN POND', TOPY, wPond, T0(2));
  L('EVAPORATES', TOPY, T0(2) + 0.6, T0(3), { color: '#ffb347' });
  L('DIRTY', TOPY, wDust, T0(4), { color: '#c99a5a' });
  L('EXPOSED', TOPY, T0(4) + 0.3, T0(5), { color: '#ff5a3c' });
  L('UNDERGROUND', TOPY, wUnder - 0.1, T0(6), { color: '#9fe3ff' });
  L('≈ 140 m LONG', TOPY, w140, T0(7));
  L('65 m WIDE', LOWY, w65, T0(7));
  L('≈ 80,000 m³', TOPY, w80k, T0(8), { color: '#9fe3ff' });
  const poolCount = liveLabel(scene, { color: '#9fe3ff' }); poolCount.visible = false; hud.push({ s: poolCount, sy: LOWY, sx: 0, t0: w30 - 0.2, t1: T0(8), frac: 0.042 });
  L('TOO WIDE!', TOPY, T0(8) + 0.3, w336 - 0.1, { color: '#ff5a3c' });
  const colCount = liveLabel(scene); colCount.visible = false; hud.push({ s: colCount, sy: TOPY, sx: 0, t0: w336 - 0.1, t1: T0(9), frac: 0.042 });
  L('12 ROWS', LOWY, w12, T0(9));
  L('RECYCLED COLUMNS', TOPY, wRecycle - 0.1, T0(10));
  L('MARBLE · GRANITE · ODD SIZES', LOWY, wMatch - 0.6, T0(10), { frac: 0.034 });
  L('MEDUSA', TOPY, wMedusa, wSide);
  L('SIDEWAYS', TOPY, wSide, wUpside);
  L('UPSIDE DOWN', TOPY, wUpside, wKnows);
  L('WHY? NOBODY KNOWS', TOPY, wKnows, T0(11), { color: '#ffd25a' });
  L('STARE = STONE', TOPY, T0(11) + 0.2, wGlasses);
  const wBeak = at(/beak/i, T0(11) + 2, T0(11) + 4.2), bonkT = Math.min(wBeak + 0.35, T1(11) - 1.3);
  L('BONK!', TOPY, bonkT, T0(12), { color: '#ffd25a', frac: 0.06 });
  L('4 m BRICK WALLS', TOPY, w4 - 0.1, T0(13));
  L('WATERPROOF MORTAR', LOWY, wMortar - 0.2, T0(13), { color: '#ffb59a' });
  L('AQUEDUCT', TOPY, wAqua, T0(14), { color: '#9fe3ff' });
  L('FROM THE FORESTS', LOWY, wForest - 0.1, T0(14));
  L('FORGOTTEN FOR CENTURIES', TOPY, wForgot - 0.1, T0(15), { frac: 0.036 });
  L('FISH!', TOPY, wFish, T0(16), { color: '#ffd25a', frac: 0.06 });
  L('≈ 1,500 YEARS LATER', TOPY, w1500 - 0.1, T0(17));
  const title = L('YEREBATAN CISTERN', TOPY + 0.05, T0(17) + 0.3, T0(18), { frac: 0.05 });
  L('Istanbul · c. 532 CE', LOWY, T0(17) + 0.8, T0(18), { frac: 0.032 });
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1); nextB.visible = false;

  // ---------------- timeline ----------------
  const skyDay = new THREE.Color('#f2f6f9'), skyGold = new THREE.Color('#ffe2b8'), darkBg = new THREE.Color('#1a120c');
  let skyBg = scene.background;
  const hemiSky0 = hemi.color.clone(), hemiGr0 = hemi.groundColor.clone();
  const interiorShot = t => inS(t, 8, 11) || inS(t, 16);
  const xrayShot = t => (t >= T0(5) + 0.35 && t < T0(8)) || inS(t, 12) || inS(t, 14, 15) || t >= T0(17);
  const waterLevel = t => {
    if (t < T0(7)) return FL + 0.01;
    if (t < T0(8)) return lerp(FL + 0.01, -8, prog(t, w80k - 0.3, 2.6, ease.inOut));
    if (t < T0(9)) return -9.5;
    if (inS(t, 12)) return -8;
    if (inS(t, 14, 15)) return -9.5;
    return WL_TODAY;
  };
  const colRise = t => (t < T0(8) ? 0 : t >= T0(9) ? 1 : null);   // null = animating (per row)
  const rowK = (t, j) => prog(t, w336 - 0.2 + (NZ - 1 - j) * 0.16, 0.5, ease.out);
  const medEyes = t => (inS(t, 11) ? (t < wGlasses ? 0.5 + 0.5 * Math.sin(t * 14) ** 2 : 0.3) : inS(t, 10) ? 0.15 * prog(t, wKnows, 0.5) : 0);
  const mortarK = t => (inS(t, 12) ? prog(t, wMortar - 0.3, 1.4, ease.inOut) : 0);

  let lastRise = -1, lastSag = -1;
  on(t => {
    const interior = interiorShot(t), xray = xrayShot(t), gold = t >= T0(17) - 0.05;
    // --- light mood ---
    if (interior) {
      if (scene.background && scene.background.isTexture) skyBg = scene.background;
      scene.background = darkBg; scene.fog.color.set('#24180f'); scene.fog.near = 14; scene.fog.far = 95;
      hemi.color.set('#ffd9b0'); hemi.groundColor.set('#5a3a24'); hemi.intensity = 1.05; sun.intensity = 0; sun.castShadow = false;
    } else {
      if (!scene.background || !scene.background.isTexture) scene.background = skyBg;
      const gk = gold ? prog(t, T0(17) - 0.05, 1.4) : 0;
      setGolden(gk); skyBg = scene.background;
      hemi.color.copy(hemiSky0); hemi.groundColor.copy(hemiGr0); hemi.intensity = 1.5 - 0.5 * gk; sun.intensity = 2.6; sun.castShadow = true;
      scene.fog.color.copy(skyDay).lerp(skyGold, gk); scene.fog.near = 300; scene.fog.far = inS(t, 13) ? 1400 : 1100;
    }
    // sun / shadow focus
    const fz = inS(t, 13) ? -520 : 0, fx = inS(t, 13) ? AQ.x : 0;
    sun.target.position.set(fx, 0, fz); sun.position.set(fx + 120 + (gold ? 120 * prog(t, T0(17), 1.4) : 0), gold ? 200 - 140 * prog(t, T0(17), 1.4) : 200, fz + 140);

    // --- cutaway ---
    xrayHide.forEach(o => (o.visible = !xray));
    frontWall.visible = !xray;
    underHall.visible = !interior;
    table.visible = true;
    const ghost = inS(t, 14, 15);
    lidMat.opacity = ghost ? 0.3 : 1; lidMat.depthWrite = !ghost;
    vaultMat.opacity = ghost ? 0.4 : 1; vaultMat.depthWrite = !ghost;
    walkers.forEach(w => { if (w.front) w.p.visible = !xray; });

    // --- city life ---
    walkers.forEach(w => { const x = w.plaza ? -28 + ((((w.x0 + w.v * t)) % 46) + 46) % 46 : -270 + ((((w.x0 + w.v * t) + 270) % 540) + 540) % 540; w.p.position.x = x; w.p.position.y = Math.abs(Math.sin(t * 6 + w.ph)) * 0.08; });
    boats.forEach(b => { b.g.position.set(-420 + ((((b.x0 + b.v * t) + 420) % 840) + 840) % 840, Math.sin(t * 1.3 + b.ph) * 0.2, b.z); b.g.rotation.set(Math.sin(t * 1.1 + b.ph) * 0.05, b.v > 0 ? 0 : Math.PI, 0); });

    // --- pond (S1-S4) ---
    const pondOn = t >= wPond - 0.4 && t < T0(5) + 0.35;
    pond.visible = pondOn;
    if (pondOn) {
      const pk = prog(t, wPond - 0.4, 0.6, ease.back);
      pond.scale.set(pk, 1, pk);
      const lvl = t < T0(2) ? 1.0 : lerp(1.0, 0.35, prog(t, T0(2) + 0.3, D(2) + 0.2, ease.inOut));
      pondW.scale.y = lvl; bathMark.visible = t >= T0(2) + 0.6;
      pTexW.offset.set(t * 0.12, Math.sin(t * 0.7) * 0.1);
      const dirt = prog(t, wDust - 0.2, 2.2);
      pondMat.color.setRGB(lerp(1, 0.62, dirt), lerp(1, 0.52, dirt), lerp(1, 0.3, dirt));
      steam.visible = inS(t, 2);
      if (steam.visible) reinstance(steam, (o, i, d) => { const a = ((t * 0.45 + o.ph) % 1); d.position.y = lvl + 0.2 + a * 7; d.scale.setScalar(0.6 + a * 2.2); d.rotation.set(t + i, t * 0.7, 0); });
      debris.visible = t >= wDust - 0.3 && t < T0(5);
      if (debris.visible) reinstance(debris, (o, i, d) => { const ta = wDust - 0.3 + o.ph * 2.6; const k = clamp((t - ta) / 0.9); d.visible = t > ta; d.position.y = t < ta ? -50 : lerp(9, lvl + 0.08, ease.in(k)); d.position.x += Math.sin(t * 2 + o.sp) * (1 - k) * 1.5; d.rotation.set((1 - k) * t * 4 + o.sp, t * 0.3 + o.sp, (1 - k) * t * 3); });
      pondPeople.forEach((p, n) => { p.g.position.y = Math.abs(Math.sin(t * 4 + p.ph)) * 0.12; p.g.rotation.y = -p.a + Math.PI / 2 + Math.sin(t * 2 + p.ph) * 0.3; p.g.visible = !(inS(t, 4) && n % 3 === 0); });
      // the spoiler: walks up, tips muck in (S4)
      spoiler.visible = inS(t, 4);
      const sk = prog(t, T0(4), 1.0, ease.out);
      spoiler.position.set(lerp(-POND.w / 2 - 9, -POND.w / 2 - 1.6, sk), Math.abs(Math.sin(t * 7)) * 0.1 * (1 - sk), 2);
      muckB.rotation.z = -prog(t, wSpoil - 0.6, 0.4) * 2.0;
      muck.visible = inS(t, 4) && t > wSpoil - 0.3;
      if (muck.visible) reinstance(muck, (o, i, d) => { const a = ((t - wSpoil + 0.3) * 1.5 + o.ph) % 1; d.position.set(-POND.w / 2 - 0.8 + a * 3 + o.dx * a, 1.4 + 1.2 * a - 3.0 * a * a, 2 + o.dz * a); });
    }
    // --- hall state ---
    const L0 = waterLevel(t);
    water.scale.y = Math.max(0.01, L0 - FL); water.visible = t >= T0(7);
    wTex.offset.set(t * 0.05, Math.sin(t * 0.8) * 0.03);
    hall.visible = t >= T0(5);
    mirror.visible = interior && t >= T0(9); mirror.position.y = 2 * L0; mirror.scale.y = -1;
    // columns + vaults appear in S8
    const riseState = colRise(t);
    const showCols = t >= T0(8);
    [shafts, bases, caps, mShafts, mCaps].forEach(m => (m.visible = showCols));
    medusas.forEach(m => (m.g.visible = showCols));
    const riseKey = riseState === null ? Math.round(t * 30) : riseState;
    if (riseKey !== lastRise) {
      lastRise = riseKey;
      const kf = j => (riseState === null ? rowK(t, j) : riseState);
      const upd = (m, top) => reinstance(m, (o, i, d) => { const c = colItems[i], k = kf(c.j); if (top) d.position.y = SH0 + SHH * k; else d.scale.y = Math.max(0.001, SHH * k); });
      upd(shafts, false); upd(caps, true); upd(mShafts, false); upd(mCaps, true);
      medusas.forEach(m => (m.g.scale.y = Math.max(0.001, kf(m.j))));
    }
    // ceiling: flat sheet (S5-S8) that sags in S8, vaults after the columns arrive
    const sag = inS(t, 8) ? 2.6 * prog(t, T0(8) + 0.1, 1.0, ease.out) * (1 - prog(t, w336 + 0.6, 1.4, ease.inOut)) + Math.sin(t * 25) * 0.08 * (t < w336 ? 1 : 0) : 0;
    const sagKey = Math.round(sag * 100);
    if (sagKey !== lastSag) {
      lastSag = sagKey; const p = sheetGeo.attributes.position.array;
      for (let v = 0; v < p.length; v += 3) { const x = sheetBase[v] / HX, z = sheetBase[v + 2] / HZ; p[v + 1] = sheetBase[v + 1] - sag * (1 - x * x) * (1 - z * z); }
      sheetGeo.attributes.position.needsUpdate = true; sheetGeo.computeVertexNormals();
    }
    const vaultsOn = t >= w336 + 1.2 || t >= T0(9);
    sheet.visible = t >= T0(5) && !vaultsOn; vaults.visible = vaultsOn;
    cracks.forEach((c, k) => { c.visible = inS(t, 8) && t > T0(8) + 0.4 + k * 0.08 && !vaultsOn; const x = c.position.x / HX, z = c.position.z / HZ; c.position.y = CROWN - 0.12 - sag * (1 - x * x) * (1 - z * z); });
    dust.visible = inS(t, 8) && t < w336 + 1.2;
    if (dust.visible) reinstance(dust, (o, i, d) => { const a = ((t * 0.5 + o.ph) % 1); d.position.y = CROWN - 0.4 - a * 8; d.rotation.set(t * 3 + i, t * 2, 0); });
    // lamps + glows (today look, interior)
    const lampsOn = t >= T0(9);
    lamps.visible = glows.visible = mLamps.visible = lampsOn && L0 < -13;
    if (glows.visible) reinstance(glows, (o, i, d) => { const f = 1 + 0.25 * Math.sin(t * 3.1 + o.ph) + 0.15 * Math.sin(t * 7.3 + o.ph * 2); d.scale.set(1.1 * f, 1, 0.6 + 0.25 * Math.sin(t * 2.3 + o.ph)); });
    walk.visible = t >= T0(9) && !inS(t, 12) && !inS(t, 14, 15);
    visitors.forEach((v, n) => {
      v.p.visible = inS(t, 16) || (inS(t, 9) && n < 10);
      if (v.along) { const x = -50 + ((((v.off + v.v * t) % 108) + 108) % 108); v.p.position.set(x, WALK_Y + Math.abs(Math.sin(t * 5 + n)) * 0.06, v.side); }
      else { const z = -27 + ((((v.off + v.v * t) % 54) + 54) % 54); v.p.position.set(v.side, WALK_Y + Math.abs(Math.sin(t * 5 + n)) * 0.06, z); }
    });
    // Medusa eyes
    const ek = medEyes(t); medusas.forEach(m => (m.b.userData.eyeMat.emissiveIntensity = ek * 2.2));
    // mortar coat (S12)
    const mk = mortarK(t);
    mortar.visible = mk > 0.001; mortar.scale.y = Math.max(0.001, mk);
    mortarCut.visible = mortar.visible; mortarCut.scale.y = mortar.scale.y;
    drops.visible = inS(t, 12);
    if (drops.visible) reinstance(drops, (o, i, d) => { const a = (t * 1.3 + o.ph) % 1, hit = a < 0.6 ? a / 0.6 : 1 - (a - 0.6) / 0.4; d.position.x = -HX + 0.6 + (1 - hit) * 7; d.scale.setScalar(hit > 0.9 && mk > 0.5 ? 1.5 : 1); });
    // dimension rods (S6-S7)
    kit.growRod(dimL, t >= T0(6) && t < T0(8) ? prog(t, w140 - 0.2, 0.8) : 0);
    kit.growRod(dimWall, inS(t, 12) ? prog(t, w4 - 0.2, 0.6) : 0);
    kit.growRod(dimW, t >= T0(6) && t < T0(8) ? prog(t, w65 - 0.2, 0.8) : 0);
    // buckets (S14-S15)
    bHouses.forEach((b, n) => {
      b.fw.visible = !inS(t, 14, 15);
      let by = 2.4 + Math.sin(t * 2 + n) * 0.05, show = false;
      if (inS(t, 14)) { show = true; const k = prog(t, wBucket - 0.4 + n * 0.35, 1.6, ease.inOut); by = lerp(0.9, L0 + 0.2, k) + (k > 0.98 ? Math.sin(t * 6 + n) * 0.15 : 0); }
      if (inS(t, 15)) { show = true; by = n === 1 ? lerp(L0 + 0.2, 2.2, prog(t, T0(15) + 0.1, 1.6, ease.inOut)) : L0 + 0.2 + Math.sin(t * 5 + n) * 0.1; }
      b.bucket.visible = show; b.rope.visible = show;
      b.bucket.position.set(0.6, by, 0.6);
      const top = 3.2; b.rope.position.set(0.6, by + 0.4, 0.6); b.rope.userData.len = Math.max(0.01, top - by - 0.4); kit.growRod(b.rope, 1);
      b.who.position.y = 0.3 + (show ? Math.abs(Math.sin(t * 5 + n)) * 0.12 : 0);
      splashes[n].visible = show && Math.abs(by - (L0 + 0.2)) < 0.3;
      if (splashes[n].visible) { const a = (t * 1.6 + n * 0.3) % 1; splashes[n].position.set(b.x + 0.6, L0 + 0.05, b.z + 0.6); splashes[n].scale.setScalar(0.6 + a * 2); splashes[n].material.opacity = 0.8 * (1 - a); }
    });
    fish.visible = inS(t, 15) && t > T0(15) + 0.3;
    fish.rotation.set(Math.sin(t * 18) * 0.5, t * 2, Math.sin(t * 11) * 0.4); fish.position.y = 0.55 + Math.abs(Math.sin(t * 9)) * 0.45;
    fish.userData.tail.rotation.y = Math.sin(t * 30) * 0.6;
    // aqueduct flow
    aqTex.offset.y = -t * 1.6;
    // interior moving lights
    const cam = camera;
    iLights.forEach((l, k) => { l.intensity = interior ? 75 : 0; });
    spot.intensity = inS(t, 10, 11) ? 45 : 0;
  });

  // Gus (S11 gag, S18 ending)
  const GS = 0.65;
  const gusPath = t => {
    const u = clamp((t - T0(11)) / D(11)), tb = clamp((bonkT - T0(11)) / D(11));
    const start = V3(-50.5, WALK_Y, 0.2), hit = V3(BONK.x + 1.25, WALK_Y, BONK.z);
    if (u < tb) { const k = u / tb; const kz = sm((k - 0.45) / 0.55); return { p: V3(lerp(start.x, hit.x, k), WALK_Y, lerp(start.z, hit.z, kz)), phase: 0, k }; }
    return { p: hit.clone(), phase: 1, k: clamp((u - tb) / (1 - tb)) };
  };
  on(t => {
    gus.visible = false; stars.forEach(s => (s.visible = false)); shades.visible = false;
    if (inS(t, 11)) {
      gus.visible = true; shades.visible = true; gus.scale.setScalar(GS);
      const g = gusPath(t);
      gus.position.copy(g.p);
      if (g.phase === 0) {
        const dz = gusPath(t + 0.05).p.z - g.p.z, dx = gusPath(t + 0.05).p.x - g.p.x;
        gus.rotation.set(0, Math.atan2(-dz, dx || -1e-3), Math.sin(t * 9) * 0.08);     // waddle
        gus.position.y = WALK_Y + Math.abs(Math.sin(t * 9)) * 0.06;
        gus.userData.flap(t, false);
        shades.rotation.set(0, 0, 0); shades.position.set(0, 0, 0);
      } else {
        const k = g.k, knock = Math.sin(clamp(k / 0.18) * Math.PI);
        gus.position.x = g.p.x + 0.35 * ease.out(clamp(k / 0.25));
        gus.rotation.set(0, Math.PI, 0.5 * ease.out(clamp(k / 0.2)) - 0.12 * knock);
        gus.userData.flap(t, k < 0.15);
        shades.position.set(0.0, -0.08, 0.06); shades.rotation.set(0.35, 0, -0.2);
        stars.forEach((s, n) => { s.visible = k > 0.1; const a = t * 6 + n * Math.PI / 2; s.position.set(gus.position.x + Math.cos(a) * 0.45, WALK_Y + 1.05 + Math.sin(t * 9 + n) * 0.05, gus.position.z + Math.sin(a) * 0.45); s.rotation.y = t * 5; });
      }
    } else if (t >= T0(18) - 0.02) {
      gus.visible = true; gus.scale.setScalar(0.8);
      const k = prog(t, T0(18), 0.7, ease.out);
      gus.position.set(GP.x + lerp(-4, 0, k), GP.y + lerp(2.5, 0, k) + (k < 1 ? Math.sin(k * Math.PI) * 0.8 : 0), GP.z);
      gus.userData.flap(t, k < 0.98);
      // face the camera, three-quarter
      const dx = camera.position.x - gus.position.x, dz = camera.position.z - gus.position.z;
      gus.rotation.set(0, Math.atan2(-dz, dx) - 0.55 + Math.sin(t * 2.4) * 0.12 * (k > 0.98 ? 1 : 0), 0);
    }
  });
  const GP = V3(10, 0.9, HZ + WT - 0.45);

  // ---------------- camera ----------------
  const post = (t, cam, i) => {
    // interior lights move around the look target (moving light = motion in a dark hall)
    if (interiorShot(t)) {
      const f = new THREE.Vector3(); cam.getWorldDirection(f);
      iLights.forEach((l, k) => { const a = t * (0.9 + k * 0.25) + k * 1.6, c = cam.position.clone().addScaledVector(f, 7 + k * 5); l.position.set(c.x + Math.cos(a) * 4, Math.min(-7.5, Math.max(-13, c.y + Math.sin(a * 1.3) * 1.5)), c.z + Math.sin(a) * 4); });
      if (inS(t, 10, 11)) { const a = Math.sin(t * 1.7); spot.position.set(-58, -8.5, a * 6); spot.target.position.set(colX(0), FL + 1.5, a * 3.5); }
    }
    for (const e of hud) { if (t >= e.t0 && t < e.t1) hudP(e.s, cam, e.sx, e.sy, e.frac, prog(t, e.t0, 0.35, ease.back)); else e.s.visible = false; }
    // live counters
    const n30 = clamp((t - (w30 - 0.2)) / 0.9); poolCount.userData.set(`${Math.max(1, Math.round(30 * n30))}+ OLYMPIC POOLS`);
    let nCol = 0; if (t >= w336 - 0.1) for (let j = 0; j < NZ; j++) nCol += rowK(t, j) > 0.5 ? NX : 0; colCount.userData.set(`${Math.min(336, Math.max(28, nCol))} COLUMNS`);
    // Next? bubble beside Gus
    if (gus.visible && t >= T0(18) + 0.5) {
      const lf = cam.fov; cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / cam.aspect)); cam.updateProjectionMatrix();
      gus.updateMatrixWorld(true); const hp = gus.localToWorld(V3(0.7, 1.4, 0)).project(cam); cam.fov = lf; cam.updateProjectionMatrix();
      hudP(nextB, cam, clamp(hp.x + 0.2, -0.8, 0.45), -0.25, 0.056, prog(t, T0(18) + 0.5, 0.35, ease.back));
    } else nextB.visible = false;
  };
  const dir = makeDirector(anim, camera, post);
  const C = ease.cruise;
  const orbit = (c, a0, a1, r0, r1, h0, h1, lookY = 0) => u => { const k = C(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [c.x + Math.sin(a) * r, c.y + lerp(h0, h1, k), c.z + Math.cos(a) * r], look: [c.x, c.y + lookY, c.z] }; };
  // S0 hook: low fast flight over the roofs, from the harbour to the plaza
  dir.add({ t0: 0, fov: 62, path: (u, t) => {
    const k = 1 - Math.pow(1 - u, 1.3), z = lerp(150, 34, k), x = lerp(-70, -8, k) + Math.sin(u * 7) * 6;
    const y = lerp(16, 13, k) + Math.sin(t * 3) * 0.6;
    const look = V3(x * 0.6 + 8 * Math.sin(t * 1.9), 1, z - 45).lerp(V3(POND.x, 0, POND.z), sm((u - 0.6) / 0.4));
    return { pos: [x, y, z], look: look.toArray(), roll: 0.18 * Math.sin(t * 2.6) * (1 - sm((u - 0.7) / 0.3)) };
  } });
  // S1 the pond pops in
  dir.add({ t0: T0(1), path: orbit(V3(POND.x, 0, POND.z), 0.9, 0.2, 34, 27, 15, 11, 0) });
  // S2 low at the rim: water sinking, steam
  dir.add({ t0: T0(2), path: u => { const k = C(u); return { pos: [lerp(-24, -10, k), lerp(3.2, 2.4, k), POND.z + lerp(18, 15, k)], look: [lerp(-4, 4, k), 0.6, POND.z] }; } });
  // S3-S4 debris falls in, then pull up and circle: exposed
  dir.add({ t0: T0(3), path: (u, t) => { const k = C(u); const a = lerp(-0.6, 0.9, k), r = lerp(20, 34, k); return { pos: [POND.x + Math.sin(a) * r, lerp(7, 19, k), POND.z + Math.cos(a) * r], look: [POND.x, lerp(1, 0, k), POND.z] }; } });
  // S5 the twist: dive from above the plaza, down the cut face into the hall
  dir.add({ t0: T0(5), path: u => { const k = ease.inOut(u); return { pos: [lerp(10, -6, k), lerp(34, -6, k), lerp(70, 64, k)], look: [lerp(0, 0, k), lerp(0, -9, k), lerp(5, 0, k)] }; } });
  // S6-S7 the empty hall in section: dims, then water rises
  dir.add({ t0: T0(6), fov: 60, path: u => { const k = C(u); return { pos: [lerp(-52, 46, k), lerp(-8.5, -9.8, k), lerp(53, 49, k)], look: [lerp(-24, 20, k), -10.5, 0] }; } });
  // S8 inside: ceiling sags, columns shoot up out of the water
  dir.add({ t0: T0(8), fov: 64, path: (u, t) => { const k = C(u); return { pos: [colX(22) + 2.45, lerp(-8.2, -8.8, k), lerp(colZ(0) + 1.0, colZ(3) + 2.45, k)], look: [lerp(14, 2, k), lerp(-6, -7.5, k), lerp(10, 12, k)] }; } });
  // S9 dolly down a lane of mismatched columns
  dir.add({ t0: T0(9), fov: 58, path: (u, t) => { const k = C(u); const x = lerp(-6, -34, k); return { pos: [x, -11.0 + Math.sin(t * 1.3) * 0.2, colZ(4) + 2.45 + 0.4], look: [x - 10, -10.2, colZ(4) + 2.45 - 2.2] }; } });
  // S10 the Medusa heads, close, light sweeping
  dir.add({ t0: T0(10), fov: 58, path: (u, t) => { const k = C(u); const z = lerp(4.8, -4.8, k); return { pos: [-62.55, lerp(-11.3, -11.6, k), z], look: [colX(0) + 0.7, FL + 1.0, lerp(3.2, -3.2, k)] }; } });
  // S11 Gus struts past with shades, bonks into the column
  dir.add({ t0: T0(11), fov: 54, path: (u, t) => { const g = gusPath(t).p; return { pos: [g.x - lerp(2.4, 1.9, u), WALK_Y + 1.15, g.z - lerp(2.3, 2.0, u)], look: [g.x - 0.2, WALK_Y + 0.5, g.z] }; } });
  // S12 the west wall in section: 4 m of brick, mortar coat
  dir.add({ t0: T0(12), fov: 56, path: u => { const k = C(u); return { pos: [lerp(-55, -66.5, k), lerp(-6.5, -10.5, k), lerp(48, 44, k)], look: [lerp(-69, -71, k), -9.6, HZ + 2] }; } });
  // S13 along the aqueduct toward the city
  dir.add({ t0: T0(13), fov: 60, path: (u, t) => { const k = C(u); const z = lerp(AQ.z0 + 40, AQ.z0 + 300, k); return { pos: [AQ.x + 16, lerp(20, 30, k), z], look: [AQ.x - 4, AQ.h - 2, z + 50] }; } });
  // S14 houses above, buckets down through the floors (ghosted lid + vaults)
  dir.add({ t0: T0(14), fov: 58, path: u => { const k = C(u); return { pos: [lerp(-60, -26, k), lerp(4, 2, k), lerp(52, 46, k)], look: [lerp(-46, -38, k), lerp(-3, -4.5, k), 22] }; } });
  // S15 the fish comes up
  dir.add({ t0: T0(15), fov: 54, path: (u, t) => { const b = bHouses[1]; const k = C(u), by = b.bucket.position.y, a = lerp(0.7, -0.35, k), r = lerp(7.5, 6.0, k); return { pos: [b.x + 0.6 + Math.sin(a) * r, by + lerp(1.2, 1.6, k), b.z + 0.6 + Math.cos(a) * r], look: [b.x + 0.6, by + 0.2, b.z + 0.6] }; } });
  // S16 today: glide along the walkway between glowing columns
  dir.add({ t0: T0(16), fov: 60, path: (u, t) => { const k = C(u); const x = lerp(44, 14, k); return { pos: [x, -10.2 + Math.sin(t * 1.1) * 0.15, lerp(-1.9, 1.7, k)], look: [x - 14, -10.6, lerp(2.5, -2.5, k)] }; } });
  // S17 golden reveal: the city with the hall in section below it
  dir.add({ t0: T0(17), fov: 58, path: u => { const k = C(u); return { pos: [lerp(-24, 14, k), lerp(-2, -4.5, k), lerp(64, 46, k)], look: [lerp(-4, 6, k), -8, 0] }; } });
  // S18 alongside Gus on the parapet
  const ENDD = 7.8;
  dir.add({ t0: T0(18), fov: 50, path: (u, t) => {
    const a = lerp(0.95, 0.05, u), d = ENDD * lerp(1.0, 0.97, u), c = V3(GP.x, GP.y + 0.55, GP.z);
    return { pos: [c.x + Math.sin(a) * d, c.y + 1.45 + 0.1, c.z + Math.cos(a) * d], look: [c.x, c.y + 1.45, c.z] };
  } });

  dir.punch([wSiege, wSink, wSpoil, wUnder, w140, w65, w80k, w30, w336, w12, wRecycle, wSide, wUpside, bonkT, w4, wMortar, wAqua, wFish, w1500, wName].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.t0, type: 'pop' }));
  sfx.push({ t: T0(18) + 0.5, type: 'pop' }, { t: bonkT, type: 'thud' }, { t: T0(8) + 0.4, type: 'thud' }, { t: w336 + 0.5, type: 'thud' }, { t: wFish, type: 'ding' }, { t: T0(17) + 0.3, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- sanity: end-frame Gus framing in the portrait frustum ----------------
  { const realFov = f => THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f / 2)) / camera.aspect));
    for (const t of [T0(18) + 0.8, T0(18) + 2, DUR - 0.034]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf = camera.fov; camera.fov = realFov(lf); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); gus.updateMatrixWorld(true);
      const pts = []; gus.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pts.push(V3(pa.getX(i), pa.getY(i), pa.getZ(i)).applyMatrix4(o.matrixWorld).project(camera)); });
      const xs = pts.map(p => p.x), ys = pts.map(p => p.y), w = (Math.max(...xs) - Math.min(...xs)) / 2, top = (1 - Math.max(...ys)) / 2, bot = (1 - Math.min(...ys)) / 2;
      const fwd = new THREE.Vector3(1, 0, 0).applyQuaternion(gus.quaternion), toCam = camera.position.clone().sub(gus.position).setY(0).normalize();
      console.error(`GUS t=${t.toFixed(2)} width ${(w * 100).toFixed(1)}% top ${(top * 100).toFixed(1)}% bottom ${(bot * 100).toFixed(1)}% centre ${((top + bot) / 2 * 100).toFixed(1)}% facing ${fwd.dot(toCam).toFixed(2)}`);
      camera.fov = lf; camera.updateProjectionMatrix();
    } }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
