// Great Zimbabwe — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import * as L from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const { EA, EB, WH, DEMO, DOME, HILL } = L;
  const [DX, , DZ] = DEMO, [MX, , MZ] = DOME, [HX, , HZ] = HILL;

  // ---------------- world ----------------
  kit.plane(scene, [3000, 3000], 0xc7b98a, [0, 0, 0]);
  const rW = rng(21);
  // dry grass tufts + pebbles (texture for close camera moves)
  const tufts = [], pebbles = [];
  for (let i = 0; i < 7000; i++) {
    const a = rW() * Math.PI * 2, rr = Math.sqrt(rW()) * 300, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    tufts.push({ p: [x, 0.3, z], s: [0.5 + rW() * 0.5, 0.6 + rW() * 0.7, 0.5 + rW() * 0.5], r: rW() * 6, c: [0x9c9a55, 0xb3a25a, 0x8f8f4c, 0xc2ad62][i % 4] });
  }
  for (let i = 0; i < 900; i++) {
    const a = rW() * Math.PI * 2, rr = Math.sqrt(rW()) * 280;
    const s = 0.3 + Math.pow(rW(), 3) * 1.6;
    pebbles.push({ p: [Math.cos(a) * rr, s * 0.25, Math.sin(a) * rr], s: [s, s * 0.6, s * 0.8], r: rW() * 6, c: [0xa59e92, 0x948c80, 0xb7b0a3][i % 3] });
  }
  const tuftGeo = new THREE.ConeGeometry(0.5, 1, 5);
  L.instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), tufts, false, tuftGeo);
  L.instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), pebbles, true, new THREE.IcosahedronGeometry(0.6, 0));
  // darker patches
  for (let i = 0; i < 40; i++) { const pp = kit.plane(scene, [20 + rW() * 40, 20 + rW() * 40], 0xb9aa78, [(rW() - 0.5) * 600, 0.02 + i * 0.001, (rW() - 0.5) * 600]); pp.rotation.z = rW() * 3; }

  const graniteMat = kit.mat(0xa9a295, { roughness: 0.92 });
  const boulder = (parent, [x, y, z], s, seed = 1) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), graniteMat); const r = rng(seed);
    const pos = m.geometry.attributes.position; for (let i = 0; i < pos.count; i++) pos.setXYZ(i, pos.getX(i) * (0.85 + r() * 0.3), pos.getY(i) * (0.85 + r() * 0.3), pos.getZ(i) * (0.85 + r() * 0.3));
    m.geometry.computeVertexNormals(); m.material = graniteMat;
    m.scale.set(s, s * 0.75, s); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  };

  // Hill Complex: granite kopje with boulders and walls winding between them
  const hill = new THREE.Mesh(new THREE.SphereGeometry(75, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x9c9472, { roughness: 0.95 }));
  hill.scale.y = 0.55; hill.position.set(HX, 0, HZ); hill.receiveShadow = true; scene.add(hill);
  const rH = rng(8), hillTop = 75 * 0.55;
  for (let i = 0; i < 26; i++) { const a = rH() * 6.28, rr = rH() * 34; const hy = hillTop * Math.sqrt(Math.max(0, 1 - (rr / 75) ** 2)); boulder(scene, [HX + Math.cos(a) * rr, hy + 2, HZ + Math.sin(a) * rr], 4 + rH() * 7, i + 3); }
  const hillWallPts = []; for (let i = 0; i < 40; i++) { const a = -0.4 + i * 0.07, rr = 30 + Math.sin(i * 0.8) * 4; hillWallPts.push([HX + Math.cos(a) * rr, HZ + Math.sin(a) * rr]); }
  const hillWall = L.makeWall(scene, { pts: hillWallPts, H: 5, tb: 2.4, tt: 1.4, rng, seed: 9, noCap: false });
  { const rr0 = 32, hy = hillTop * Math.sqrt(1 - (rr0 / 75) ** 2); hillWall.group.position.y = hy - 3; }

  // valley boulders, trees
  for (let i = 0; i < 18; i++) { const a = rW() * 6.28, rr = 110 + rW() * 120; boulder(scene, [Math.cos(a) * rr, 0.6, Math.sin(a) * rr], 1.5 + rW() * 3, 40 + i); }
  const avoid = (x, z) => Math.hypot(x / (EA + 14), z / (EB + 14)) < 1 || Math.hypot(x - DX, z - DZ) < 28 || Math.hypot(x - MX, z - MZ) < 34 || Math.hypot(x + 30, z - 75) < 18;
  for (let i = 0; i < 90; i++) { const x = (rW() - 0.5) * 520, z = (rW() - 0.5) * 520; if (avoid(x, z) || Math.hypot(x - HX, z - HZ) < 80) continue; kit.tree(scene, [x, 0, z], 1.6 + rW() * 1.4); }

  // daga huts (outside always; inside the enclosure from S18)
  const hutsOut = [];
  for (let i = 0; i < 60 && hutsOut.length < 26; i++) {
    const a = rW() * 6.28, rr = 75 + rW() * 90, x = Math.cos(a) * rr * 1.2, z = Math.sin(a) * rr;
    if (avoid(x, z) || hutsOut.some(h => Math.hypot(h.position.x - x, h.position.z - z) < 11)) continue;
    const h = L.hut(scene, kit, [x, 0, z], 0.9 + rW() * 0.3); h.rotation.y = rW() * 6; hutsOut.push(h);
  }
  const hutsIn = [[-18, 8], [-6, 16], [8, 10], [-26, -8], [20, 14], [-12, -16]].map(([x, z], i) => { const h = L.hut(scene, kit, [x, 0, z], 0.9); h.rotation.y = i; h.visible = false; return h; });

  // villagers + cattle
  const villagers = [];
  for (let i = 0; i < 46; i++) { const a = rW() * 6.28, rr = 60 + rW() * 80; const p = kit.person(scene, [Math.cos(a) * rr * 1.2, 0, Math.sin(a) * rr]); villagers.push({ p, a, rr, v: (rW() < 0.5 ? -1 : 1) * (0.02 + rW() * 0.02) }); }
  const herd = [];
  for (let i = 0; i < 9; i++) herd.push({ c: L.cow(scene, kit, [0, 0, 0], [0x7a4a2c, 0xe8e0d0, 0x3a2e28, 0xa0603a][i % 4]), dx: (i % 3) * 3.2 - 3, dz: Math.floor(i / 3) * 2.6 - 2.6 + (i % 2) * 0.8 });
  const herders = [kit.person(scene, [0, 0, 0]), kit.person(scene, [0, 0, 0])];

  // ---------------- S0: the king on a boulder ----------------
  const KX = -30, KZ = 75;
  boulder(scene, [KX, 1.2, KZ], 3.2, 77);
  const king = kit.person(scene, [KX, 3.4, KZ], 1.1);
  const crown = kit.box(king, [0.42, 0.18, 0.42], 0xf2c14e, [0, 1.68, 0], { emissive: 0x6a4a00, emissiveIntensity: 0.4 });
  const robe = kit.box(king, [0.75, 0.9, 0.5], 0x8a3b2e, [0, 0.45, 0]);
  const arm = new THREE.Group(); arm.position.set(0, 1.15, 0.2); king.add(arm); kit.box(arm, [0.12, 0.12, 0.8], 0x161616, [0, 0, 0.4]);
  const bigWalls = kit.bubble(scene, 'Big walls!', [KX + 0.5, 9.2, KZ], 2.0); bigWalls.visible = false;

  // ---------------- S1-S3: boulder heap on the demo pad ----------------
  const heap = [], rB = rng(33);
  for (let i = 0; i < 46; i++) {
    const row = i < 22 ? 0 : i < 37 ? 1 : 2, n = [22, 15, 9][row], k = i - [0, 22, 37][row];
    const x = DX - 11 + (k + 0.5) * (22 / n) + (rB() - 0.5) * 0.4, y = 0.9 + row * 1.45, z = DZ + (rB() - 0.5) * 0.8;
    const b = boulder(scene, [x, y, z], 0.95 + rB() * 0.35, 100 + i); b.visible = false;
    const out = new THREE.Vector3(x + (rB() - 0.5) * 7, 0.8, z + (rB() < 0.5 ? -1 : 1) * (2 + rB() * 5));
    heap.push({ b, fin: new THREE.Vector3(x, y, z), from: new THREE.Vector3(x + (rB() - 0.5) * 12, y + 14 + rB() * 8, z - 24 - rB() * 10), out, d: rB() });
  }
  const heapWorkers = kit.crowd(scene, 6, [DX - 12, DZ + 6, DX + 12, DZ + 9], 0, 41);
  const notAgain = kit.bubble(scene, 'Not again!', [DX + 9, 4.6, DZ + 7.5], 1.6); notAgain.visible = false;
  // rain
  const rainList = []; const rR = rng(55);
  for (let i = 0; i < 700; i++) rainList.push({ p: [DX + (rR() - 0.5) * 50, rR() * 22, DZ + (rR() - 0.5) * 44], s: [0.04, 1.0, 0.04] });
  const rain = L.instBoxes(scene, kit.mat(0xcfe4f2, { transparent: true, opacity: 0.7, unique: true }), rainList, false);
  rain.visible = false; const rainY = rainList.map(o => o.p[1]);
  const rainDummy = new THREE.Object3D();

  // ---------------- S4-S6: granite dome, exfoliation sheets, fire & water ----------------
  const dome = new THREE.Mesh(new THREE.SphereGeometry(16, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x8c8476, { roughness: 0.95 }));
  dome.scale.y = 0.55; dome.position.set(MX, 0, MZ); dome.castShadow = dome.receiveShadow = true; scene.add(dome);
  { const rD = rng(91), list = [];
    for (let i = 0; i < 260; i++) { const a = rD() * 6.28, el = rD() * 1.35, rr = 16.1; const x = MX + Math.cos(a) * Math.cos(el) * rr, z = MZ + Math.sin(a) * Math.cos(el) * rr, y = Math.sin(el) * rr * 0.55; const s = 0.25 + rD() * 0.7; list.push({ p: [x, y, z], s: [s * 1.6, s * 0.5, s], r: rD() * 6, c: [0x8f887c, 0xb9b2a5, 0x9d968a][i % 3] }); }
    L.instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), list, true, new THREE.IcosahedronGeometry(0.6, 0));
    for (let i = 0; i < 14; i++) { const a = rD() * 6.28; boulder(scene, [MX + Math.cos(a) * (18 + rD() * 6), 0.7, MZ + Math.sin(a) * (18 + rD() * 6)], 1 + rD() * 1.8, 200 + i); } }
  const quarryCrew = kit.crowd(scene, 8, [MX + 14, MZ + 8, MX + 26, MZ + 20], 0, 92);
  const sheetMat = kit.mat(0xf3e6c8, { roughness: 0.8, side: THREE.DoubleSide, emissive: 0x3a3020, emissiveIntensity: 0.6 }); sheetMat.side = THREE.DoubleSide;
  const sheets = [];
  for (let k = 0; k < 5; k++) {
    const phi0 = 1.2 + k * 0.42;   // azimuth around the dome facing the camera side (+x / +z)
    const geo = new THREE.SphereGeometry(16.6, 10, 5, phi0, 0.4, 0.45, 0.8);
    const m = new THREE.Mesh(geo, sheetMat); m.castShadow = m.receiveShadow = true;
    const piv = new THREE.Group(); piv.position.set(MX, 0, MZ); piv.scale.y = 0.55; piv.add(m); scene.add(piv);
    const mid = phi0 + 0.2; const dir = new THREE.Vector3(-Math.cos(mid), 0, Math.sin(mid));
    sheets.push({ piv, dir }); piv.visible = false;
  }
  const lblSheets = kit.label(scene, 'PEELS IN SHEETS', [MX + 6, 19, MZ + 6], 1.3); lblSheets.visible = false;
  // fire + water on a slab next to the dome
  const FX = MX + 22, FZ = MZ + 10;
  const slabCells = []; const rF = rng(66);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
    const b = kit.box(scene, [0.98, 0.55, 0.98], 0xc4bdb0, [FX - 2.5 + i, 0, FZ - 1.5 + j], { unique: true, roughness: 0.9 });
    slabCells.push({ b, i, j, home: b.position.clone(), jit: rF() });
  }
  const flames = []; const fireMat = kit.mat(0xff7a1a, { emissive: 0xff5a00, emissiveIntensity: 1.6, unique: true });
  const fireMat2 = kit.mat(0xffcf3a, { emissive: 0xffb000, emissiveIntensity: 1.8, unique: true });
  for (let k = 0; k < 9; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.6, 6), k % 2 ? fireMat2 : fireMat); f.position.set(FX - 2 + (k % 5) * 1.0, 1.3, FZ - 1 + Math.floor(k / 5) * 1.6); scene.add(f); flames.push(f); }
  const logs = []; for (let k = 0; k < 5; k++) { const l = kit.box(scene, [3.6, 0.22, 0.22], 0x5a3a22, [FX, 0.55, FZ - 1.2 + k * 0.6]); l.rotation.y = (k - 2) * 0.3; logs.push(l); }
  const pourer = kit.person(scene, [FX + 4.2, 0, FZ + 1.8], 1.05); const pot = kit.box(pourer, [0.6, 0.6, 0.6], 0x8a4f2e, [-0.45, 1.2, 0]);
  const fireTender = kit.person(scene, [FX - 4.2, 0, FZ + 2.2], 1.0);
  const drops = []; for (let k = 0; k < 40; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), kit.mat(0x7ec4ea, { emissive: 0x2a6a9a, emissiveIntensity: 0.3 })); scene.add(d); drops.push({ d, u: rF(), v: rF() }); d.visible = false; }
  const steam = []; const steamMat = kit.mat(0xffffff, { transparent: true, opacity: 0.55, unique: true });
  for (let k = 0; k < 16; k++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 0), steamMat); scene.add(s); steam.push({ s, u: rF(), x: (rF() - 0.5) * 5, z: (rF() - 0.5) * 3 }); s.visible = false; }
  const lblCrack = kit.label(scene, 'CRACK!', [FX, 5.4, FZ], 1.6, { color: '#ffd166' }); lblCrack.visible = false;

  // ---------------- S7-S10: demo walls on the pad ----------------
  const course = L.makeWall(scene, { pts: [[DX - 9, DZ], [DX + 9, DZ]], H: 3.2, tb: 1.6, tt: 1.6, rng, seed: 12 });
  course.group.visible = false;
  const flyers = []; for (let k = 0; k < 6; k++) flyers.push(kit.box(scene, [0.7, 0.28, 0.42], 0xbdb5a6, [0, 0, 0], { center: true }));
  const stack = []; for (let k = 0; k < 24; k++) stack.push(kit.box(scene, [0.7, 0.28, 0.42], 0xb3ab9d, [DX + 12 + (k % 4) * 0.8, Math.floor(k / 8) * 0.3, DZ + 3 + Math.floor((k % 8) / 4) * 0.5]));
  const masons = kit.crowd(scene, 5, [DX - 8, DZ + 2.5, DX + 10, DZ + 4], 0, 77);
  const lblNoMortar = kit.label(scene, 'NO MORTAR', [DX, 7.6, DZ], 1.5, { color: '#ffd166' }); lblNoMortar.visible = false;

  const thin = L.makeWall(scene, { pts: [[DX - 6, DZ], [DX + 6, DZ]], H: 9, tb: 1.0, tt: 1.0, rng, seed: 13 });
  thin.group.visible = false;
  const warn = kit.label(scene, '!', [DX, 13.5, DZ], 3.2, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;

  const thick = L.makeWall(scene, { pts: [[DX - 6, DZ], [DX + 6, DZ]], H: 9, tb: 6, tt: 2.6, rng, seed: 14, coreColor: 0x8a8174 });
  thick.group.visible = false;
  const arrowMat = kit.mat(P.cable, { emissive: P.cable, emissiveIntensity: 0.35, unique: true });
  const arrows = [];
  for (const s of [-1, 1]) for (const y0 of [8.2, 5.0]) {
    const zTop = DZ + s * (1.3 + (3 - 1.3) * (1 - y0 / 9)) + s * 0.9;
    const g = new THREE.Group(); scene.add(g);
    const a = [DX + 6.4, y0, zTop], b = [DX + 6.4, y0 - 2.4, zTop - s * 0.9];
    const rd = kit.rod(g, a, b, 0.12, 0, { material: arrowMat });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.7, 8), arrowMat); cone.position.set(...b);
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize().negate()); cone.rotateX(Math.PI);
    g.add(cone); g.visible = false; arrows.push({ g, rd });
  }
  const dimBase = kit.rod(scene, [DX + 6.6, 0.25, DZ - 3], [DX + 6.6, 0.25, DZ + 3], 0.1, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 }); dimBase.visible = false;
  const lbl6 = kit.label(scene, 'UP TO 6 m', [DX + 6.8, -1.2, DZ], 1.4); lbl6.visible = false;
  const lblLock = kit.label(scene, 'LEANS IN = LOCKS', [DX + 6.4, 12.2, DZ], 1.3, { color: '#ffd166' }); lblLock.visible = false;

  // ---------------- the Great Enclosure ----------------
  const outer = L.makeWall(scene, { pts: L.ellipsePts(EA, EB, 900), closed: true, H: WH, tb: L.WTB, tt: L.WTT, rng, seed: 3 });
  // narrow parallel passage on the north-east: inner wall offset inward
  const PTH0 = -1.95, PTH1 = -0.62;
  const innerPts = []; for (let i = 0; i <= 80; i++) innerPts.push(L.ellAt(PTH0 + (PTH1 - PTH0) * i / 80, -(L.WTB / 2 + 1.6 + 1.6)));
  const inner = L.makeWall(scene, { pts: innerPts, H: 9.5, tb: 3.2, tt: 1.6, rng, seed: 4 });
  // entrance gap look: dark doorway boxes on the outer wall (south-west) and passage
  const [twx, twz] = L.ellAt(-0.42, -11);
  const tower = L.makeTower(scene, { x: twx, z: twz, rng });
  const smallTower = L.makeTower(scene, { x: twx + 4.5, z: twz - 3.5, H: 3.2, r0: 1.4, r1: 0.9, rng, seed: 6 });
  // drains through the base (south side)
  const drains = [];
  for (const th of [1.2, 1.45, 1.7, 1.95]) {
    const [x, z] = L.ellAt(th, L.WTB / 2 + 0.05); const [x2, z2] = L.ellAt(th, L.WTB / 2 + 4.5);
    const hole = kit.box(scene, [0.75, 0.55, 0.75], 0x1e1a16, [x, 0.08, z]); hole.rotation.y = -Math.atan2(z2 - z, x2 - x);
    const stream = kit.rod(scene, [x, 0.12, z], [x2, 0.06, z2], 0.22, 0, { material: kit.mat(0x6fb3d2, { emissive: 0x2a7aa8, emissiveIntensity: 0.35, unique: true }) });
    const puddle = new THREE.Mesh(new THREE.CircleGeometry(1.6, 14), kit.mat(0x6fb3d2, { roughness: 0.3, unique: true })); puddle.rotation.x = -Math.PI / 2; puddle.position.set(x2, 0.05, z2); scene.add(puddle);
    const dd = []; for (let k = 0; k < 8; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 4), kit.mat(0x9fd3ee, { emissive: 0x3a8ac0, emissiveIntensity: 0.4 })); scene.add(d); dd.push(d); }
    drains.push({ hole, stream, puddle, dd, a: [x, z], b: [x2, z2] });
  }
  const lblDrain = kit.label(scene, 'DRAINS', [0, 6.5, EB + 10], 1.8); lblDrain.visible = false;
  // chevron band near the top of the outer wall (south-east)
  const CH0 = 0.35, CH1 = 1.35, chev = [];
  {
    const pth = L.makePath(L.ellipsePts(EA, EB, 900), true);
    // walk the ellipse param range by angle -> approximate arc positions
    const n = 70;
    for (let i = 0; i < n; i++) {
      const th = CH0 + (CH1 - CH0) * (i + 0.5) / n;
      for (const s of [-1, 1]) {
        const yy = WH - 1.1, half = (L.WTB + (L.WTT - L.WTB) * (yy / WH)) / 2 + 0.3;
        const [x, z] = L.ellAt(th, half); const [x2, z2] = L.ellAt(th + 0.004, half);
        const ry = Math.atan2(-(z2 - z), x2 - x);
        chev.push({ p: [x, yy, z], s: [0.95, 0.2, 0.3], r: ry, rz: s * 0.7, th, i });
      }
    }
    void pth;
  }
  const chevMesh = (() => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0x4e4740, { unique: true, roughness: 0.9 }), chev.length);
    const d = new THREE.Object3D();
    chev.forEach((c, i) => { d.position.set(...c.p); d.rotation.order = 'YXZ'; d.rotation.set(0, c.r, c.rz); d.position.x += Math.cos(c.r) * 0.0; d.scale.set(...c.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
    m.castShadow = true; scene.add(m); m.count = 0; return m;
  })();
  const lblChev = kit.label(scene, 'CHEVRONS', [0, 0, 0], 1.5, { color: '#ffd166' }); lblChev.visible = false;

  const passWalkers = [];
  for (let k = 0; k < 6; k++) passWalkers.push(kit.person(scene, [0, 0, 0]));
  const passPath = L.makePath(Array.from({ length: 81 }, (_, i) => L.ellAt(PTH0 + (PTH1 - PTH0) * i / 80, -(L.WTB / 2 + 0.8))), false);

  const lbl11 = kit.label(scene, '11 m', [0, 0, 0], 2.6); lbl11.visible = false;
  const dim11 = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.14, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 }); dim11.visible = false;
  const lbl250 = kit.label(scene, '≈ 250 m AROUND', [0, 30, 0], 5.5); lbl250.visible = false;
  const lbl9 = kit.label(scene, '≈ 9 m', [twx, 12.6, twz], 1.6); lbl9.visible = false;
  const lblSolid = kit.label(scene, 'SOLID', [twx, 0, twz], 1.2, { color: '#ffd166' }); lblSolid.visible = false;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.9); gus.visible = false;
  const GTH = 1.62;                                   // south side of the wall, facing the valley
  const [gwx, gwz] = L.ellAt(GTH, 0), [gox, goz] = L.ellAt(GTH, 3);
  const gOut = new THREE.Vector3(gox - gwx, 0, goz - gwz).normalize();
  const looseStone = kit.box(scene, [0.75, 0.3, 0.7], 0xb8b0a2, [0, 0, 0], { center: true });
  looseStone.visible = false;
  const huh = kit.bubble(scene, 'Huh?', [0, 0, 0], 1.0); huh.visible = false;
  const nxt = kit.bubble(scene, 'Next?', [0, 0, 0], 1.2); nxt.visible = false;

  // titles
  const title = kit.label(scene, 'GREAT ZIMBABWE', [0, 34, 0], 2.1); title.visible = false;
  const sub = kit.label(scene, 'Southern Zimbabwe · c. 11th–15th c.', [0, 29, 0], 1.15); sub.visible = false;
  const lblShona = kit.label(scene, 'BUILT BY ANCESTORS OF THE SHONA', [0, 30, 0], 1.25); lblShona.visible = false;

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };

  const _f = new THREE.Vector3(), _u = new THREE.Vector3();
  const hud = (o, yFrac, dist = 20) => { camera.updateMatrixWorld(); camera.getWorldDirection(_f); _u.setFromMatrixColumn(camera.matrixWorld, 1); const half = dist * Math.tan(camera.fov * Math.PI / 360); o.position.copy(camera.position).addScaledVector(_f, dist).addScaledVector(_u, yFrac * half); };
  // ---------------- timeline ----------------
  on(t => {
    const fx = t < T0(1) ? KX : t < T0(4) ? DX : t < T0(7) ? MX + 10 : t < T0(11) ? DX : 0;
    const fz = t < T0(1) ? KZ : t < T0(4) ? DZ : t < T0(7) ? MZ : t < T0(11) ? DZ : 0;
    focusSun(fx, t >= T0(18) && t < T0(19) ? -60 : fz);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // ambient life
    villagers.forEach((v, i) => { const a = v.a + v.v * t; v.p.position.set(Math.cos(a) * v.rr * 1.2, Math.abs(Math.sin(t * 8 + i)) * 0.08, Math.sin(a) * v.rr); });
    const hx = lerp(-70, 40, ((t * 0.035) % 1)), hz = 92;
    herd.forEach((h, i) => { const x = KX - 52 + ((t * 2.2 + i * 1.6) % 70), z = KZ + 6 + h.dz; h.c.position.set(x + h.dx * 0.3, 0, z); h.c.rotation.y = 0; h.c.userData.walk(t + i); });
    herders.forEach((p, i) => p.position.set(KX - 50 + ((t * 2.2 + i * 6) % 70), 0, KZ + 10 + i * 1.5));
    void hx; void hz;

    // S0 king
    arm.rotation.x = -0.6 - 0.2 * Math.sin(t * 3); arm.visible = t < T0(1);
    showPop(bigWalls, t, 1.6, T0(1));

    // S1-S3 heap
    const heapOn = t >= T0(1) && t < T0(4);
    heap.forEach((h, i) => {
      h.b.visible = heapOn; if (!heapOn) return;
      const ta = T0(1) + 0.15 + h.d * (D(1) * 0.7);
      const k = prog(t, ta, 0.55, ease.in);
      const p = h.from.clone().lerp(h.fin, k); if (t < ta) h.b.visible = false;
      const sl = prog(t, T0(3) + 0.5 + h.d * 1.2, 1.1, ease.out);
      if (sl > 0) { p.copy(h.fin).lerp(h.out, sl); p.y += Math.sin(sl * Math.PI) * 0.6; }
      h.b.position.copy(p); h.b.rotation.set(t * 2 * (1 - k) + sl * 4, h.d * 6 + sl * 3, 0);
    });
    heapWorkers.forEach((p, i) => { p.visible = heapOn; p.position.y = Math.abs(Math.sin(t * 7 + i)) * 0.15; });
    rain.visible = t >= T0(3) - 0.2 && t < T0(4);
    if (rain.visible) { rainList.forEach((o, i) => { const y = ((rainY[i] - t * 26) % 22 + 22) % 22; rainDummy.position.set(o.p[0], y, o.p[2]); rainDummy.rotation.set(0, 0, 0.12); rainDummy.scale.set(...o.s); rainDummy.updateMatrix(); rain.setMatrixAt(i, rainDummy.matrix); }); rain.instanceMatrix.needsUpdate = true; }
    showPop(notAgain, t, T0(3) + 1.5, T0(4));

    // S4-S5 sheets peel
    sheets.forEach((s, k) => {
      s.piv.visible = t >= T0(4) && t < T0(7);
      const ta = T0(4) + 0.2 + k * 0.85, u = prog(t, ta, 1.2, ease.inOut);
      const lift = Math.sin(Math.min(1, u * 1.4) * Math.PI * 0.5);
      s.piv.position.set(MX + s.dir.x * (u * 9 + lift * 2), lift * 5 * (1 - u) + u * -2.6, MZ + s.dir.z * (u * 9 + lift * 2));
      s.piv.rotation.set(s.dir.z * u * 0.6, 0, -s.dir.x * u * 0.6);
    });
    hud(lblSheets, 0.66); showPop(lblSheets, t, T0(5) + 0.4, T0(6));
    quarryCrew.forEach((p, i) => { p.visible = t < T0(7); p.position.y = Math.abs(Math.sin(t * 7 + i)) * 0.15; p.rotation.y = t + i; });

    // S6 fire, water, crack
    const fireOn = t >= T0(6) - 0.1 && t < T0(7);
    const splashT = T0(6) + D(6) * 0.45, crackT = splashT + 0.7;
    flames.forEach((f, k) => { f.visible = fireOn && t < splashT + 0.5; const s = 0.7 + 0.45 * Math.abs(Math.sin(t * 13 + k * 1.7)); f.scale.set(1, s * (1 - prog(t, splashT, 0.5)), 1); f.position.y = 0.55 + 0.8 * s; });
    logs.forEach(l => (l.visible = fireOn && t < crackT));
    pourer.visible = fireTender.visible = fireOn;
    pourer.rotation.z = prog(t, splashT - 0.6, 0.5) * 0.35 * (1 - prog(t, splashT + 1.2, 0.5));
    drops.forEach(d => {
      const u = ((t - splashT) * 1.4 + d.u) % 1; d.d.visible = fireOn && t > splashT - 0.2 && t < crackT + 0.6;
      d.d.position.set(lerp(FX + 3.4, FX - 1.5 + d.v * 3, u), 1.6 + Math.sin(u * Math.PI) * 1.2 - u * 1.2, FZ + 1.5 - u * 2 * d.v);
    });
    steam.forEach(s => { const u = ((t - splashT) * 0.6 + s.u) % 1; s.s.visible = fireOn && t > splashT + 0.1; s.s.position.set(FX + s.x + u * 1.5, 0.8 + u * 5, FZ + s.z); s.s.scale.setScalar(0.3 + u * 0.8); });
    const cr = prog(t, crackT, 0.6, ease.back);
    slabCells.forEach(c => {
      c.b.visible = t >= T0(4) && t < T0(7);
      c.b.position.set(c.home.x + (c.i - 2.5) * 0.22 * cr, c.home.y + (c.jit - 0.5) * 0.12 * cr, c.home.z + (c.j - 1.5) * 0.22 * cr);
      c.b.material.color.setHex(t > splashT - 0.1 && t < crackT + 1.0 ? 0x9e968a : 0xc4bdb0);
    });
    showPop(lblCrack, t, crackT, T0(7));

    // S7 courses
    course.group.visible = t >= T0(7) && t < T0(8);
    course.setHeight(lerp(0.0, 3.2, prog(t, T0(7) + 0.2, D(7) - 0.4, ease.linear)));
    stack.forEach(b => (b.visible = course.group.visible));
    masons.forEach((p, i) => { const sec = t >= T0(10) && t < T0(11); p.visible = course.group.visible || sec; p.position.y = Math.abs(Math.sin(t * 6 + i)) * 0.15; if (sec) { const u = ((t - T0(10)) * 0.12 + i / 5) % 1; p.position.x = DX - 7 + u * 16; p.position.z = DZ + 4.2 + (i % 2) * 1.2; } else if (p.userData.hx != null) { p.position.x = p.userData.hx; p.position.z = p.userData.hz; } });
    masons.forEach(p => { if (p.userData.hx == null) { p.userData.hx = p.position.x; p.userData.hz = p.position.z; } });
    flyers.forEach((f, k) => {
      const u = ((t - T0(7)) * 1.2 + k / 6) % 1; f.visible = course.group.visible;
      const tx = DX - 8 + ((k * 3.1 + Math.floor((t - T0(7)) * 1.2 + k / 6) * 5.3) % 16), ty = course.h + 0.4;
      f.position.set(lerp(DX + 12.5, tx, u), lerp(0.6, ty, u) + Math.sin(u * Math.PI) * 2.2, lerp(DZ + 3.3, DZ, u)); f.rotation.set(u * 6, u * 3, 0);
    });
    hud(lblNoMortar, 0.64); showPop(lblNoMortar, t, T0(7) + 0.8, T0(8));

    // S8-S9 thin wall wobble
    thin.group.visible = t >= T0(8) && t < T0(10);
    thin.setHeight(9 * prog(t, T0(8), 0.9, ease.out));
    const wob = t >= T0(8) + 1.0 ? Math.sin((t - T0(8)) * 6.5) * 0.06 * (0.5 + prog(t, T0(8) + 1, 3)) : 0;
    thin.group.rotation.x = wob; thin.group.position.z = DZ * (1 - Math.cos(wob)) - Math.sin(wob) * 0;
    thin.group.position.y = 0;
    showPop(warn, t, T0(8) + 1.3, T0(10));

    // S10 thick battered wall + weight arrows
    thick.group.visible = t >= T0(10) && t < T0(11);
    thick.setHeight(9 * prog(t, T0(10) + 0.05, 1.0, ease.out));
    arrows.forEach((a, k) => { a.g.visible = t >= T0(10) + 1.8 + k * 0.25 && t < T0(11); if (a.g.visible) { const s = prog(t, T0(10) + 1.8 + k * 0.25, 0.4, ease.back); a.g.scale.setScalar(Math.max(0.01, s)); a.g.position.y = -Math.abs(Math.sin((t - T0(10)) * 4 + k)) * 0.4; } });
    vis(dimBase, t, T0(10) + 0.9, T0(11));
    showPop(lbl6, t, T0(10) + 0.9, T0(11));
    hud(lblLock, 0.64); showPop(lblLock, t, T0(10) + 3.0, T0(11));

    // S11 the Great Enclosure rises
    const encOn = t >= T0(11);
    outer.group.visible = encOn; inner.group.visible = encOn;
    const rise = prog(t, T0(11) + 0.1, D(11) * 0.8, ease.inOut);
    outer.setHeight(WH * rise); inner.setHeight(9.5 * rise);
    tower.group.visible = smallTower.group.visible = t >= T0(15);
    tower.setHeight(9.5 * prog(t, T0(15) + 0.2, D(15) * 0.75, ease.out));
    smallTower.setHeight(3.2 * prog(t, T0(15) + 0.6, 1.2, ease.out));
    {
      const [lx, lz] = L.ellAt(1.25, L.WTB / 2 + 1.6);
      dim11.position.set(lx, 0, lz); dim11.scale.y = Math.max(0.01, outer.h); vis(dim11, t, T0(11) + 0.4, T0(12));
      lbl11.position.set(lx, outer.h + 2.2, lz); showPop(lbl11, t, T0(11) + 2.2, T0(12));
    }
    showPop(lbl250, t, T0(11) + 3.4, T0(12));

    // S12 drains
    drains.forEach((d, k) => {
      d.hole.visible = encOn;
      const wet = t >= T0(12) + 0.3;
      d.stream.visible = wet; kit.growRod(d.stream, wet ? prog(t, T0(12) + 0.3 + k * 0.15, 0.6) : 0);
      d.puddle.visible = wet; d.puddle.scale.setScalar(Math.max(0.01, prog(t, T0(12) + 0.6 + k * 0.15, 1.5)));
      d.dd.forEach((p, j) => { const u = ((t - T0(12)) * 1.3 + j / 8) % 1; p.visible = wet && t < T0(13) + 0.5; p.position.set(lerp(d.a[0], d.b[0], u), 0.3 + Math.sin(u * Math.PI) * 0.2, lerp(d.a[1], d.b[1], u)); });
    });
    showPop(lblDrain, t, T0(12) + 0.8, T0(13));

    // S13-S14 passage walkers
    passWalkers.forEach((p, k) => { const s = ((passPath.len * 0.15 + k * 7 + (t - T0(13)) * 1.3) % (passPath.len - 4)) + 2; const q = passPath.at(s); p.position.set(q.x, 0, q.z); p.visible = t >= T0(13); });

    showPop(lbl9, t, T0(15) + 1.6, T0(16));
    lblSolid.position.set(twx, 5, twz); showPop(lblSolid, t, T0(15) + 2.4, T0(16)); lblSolid.visible = false;

    // S16 Gus gag on the wall top
    const gA = T0(16), gTop = WH + 0.32 + 0.12;
    const stoneP = new THREE.Vector3(gwx + gOut.x * 0.75, gTop - 0.05 + 0.15, gwz + gOut.z * 0.75);
    let gusOn = false;
    if (t >= gA && t < T0(17)) {
      gusOn = true;
      const land = prog(t, gA, 1.1, ease.out);
      const base = new THREE.Vector3(gwx - gOut.x * 0.4, gTop, gwz - gOut.z * 0.4);
      const tug = t > gA + 1.4 ? Math.sin((t - gA - 1.4) * 16) * 0.12 * (1 - prog(t, gA + 2.4, 0.1)) : 0;
      const yank = prog(t, gA + 2.5, 0.35, ease.out), flop = prog(t, gA + 2.5, 0.5, ease.out);
      gus.position.copy(base).addScaledVector(gOut, tug - flop * 0.9);
      gus.position.x += lerp(-14, 0, land) * gOut.z; gus.position.z += lerp(14, 0, land) * -gOut.x; gus.position.y += lerp(9, 0, land);
      gus.rotation.set(0, Math.atan2(gOut.x, gOut.z) - Math.PI / 2, flop * 1.1);
      gus.userData.flap(t, land < 0.98 || (flop > 0 && flop < 0.95));
      looseStone.visible = true;
      const fall = prog(t, gA + 2.6, 0.7, ease.in);
      looseStone.position.copy(stoneP).addScaledVector(gOut, -yank * 0.9 + fall * 1.5); looseStone.position.y -= fall * (WH - 0.2);
      looseStone.rotation.set(fall * 3, Math.atan2(gOut.x, gOut.z), 0);
      huh.position.set(gus.position.x - gOut.x * 0.5, gus.position.y + 1.6, gus.position.z - gOut.z * 0.5);
      showPop(huh, t, gA + 3.3, T0(17));
    } else { looseStone.visible = false; huh.visible = false; }

    // S17 chevrons
    chevMesh.count = t >= T0(17) ? Math.floor(chev.length * prog(t, T0(17) + 0.3, D(17) * 0.7, ease.linear)) : 0;
    chevMesh.visible = chevMesh.count > 0;
    { const [cx, cz] = L.ellAt(0.85, 6); void cx; void cz; hud(lblChev, 0.64); showPop(lblChev, t, T0(17) + 1.2, T0(18)); }

    // S18 city life
    hutsIn.forEach(h => (h.visible = t >= T0(18)));
    hud(lblShona, 0.66); showPop(lblShona, t, T0(18) + 0.6, T0(19));

    // S19-S20 titles + Gus on the tower
    hud(title, 0.7); hud(sub, 0.46);
    showPop(title, t, T0(19) + 0.6, 1e9);
    showPop(sub, t, T0(19) + 1.1, 1e9);
    if (t >= T0(20) - 0.6) {
      gusOn = true; const k = prog(t, T0(20) - 0.6, 1.3, ease.out);
      gus.position.set(twx + lerp(-16, 0, k), 9.5 + lerp(10, 0, k), twz + lerp(12, 0, k)); gus.rotation.set(0, 0.6 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
      nxt.position.set(twx + 0.4, 11.6, twz); showPop(nxt, t, T0(20) + 0.5, 1e9);
    } else nxt.visible = false;
    gus.visible = gusOn;
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const [p11x, p11z] = L.ellAt(1.25, 26);
  const PL = passPath.len, passA = passPath.at(PL - 3), pA2 = passPath.at(PL - 14), oA = L.ellAt(PTH1 - 0.2, 30);
  const pG0 = passPath.at(PL - 6), pG0l = passPath.at(PL - 20), pG1 = passPath.at(PL - 15), pG1l = passPath.at(PL - 29);
  dir.add({ t0: 0, from: { pos: [KX - 50, 1.4, KZ + 15], look: [KX - 38, 1.3, KZ + 7] }, to: { pos: [KX - 9, 5.2, KZ + 8], look: [KX, 4.6, KZ] }, ease: ease.linear, push: 0, drift: 0.2 })
    .add({ t0: T0(1), from: { pos: [DX - 20, 6, DZ + 22], look: [DX - 2, 2, DZ] }, to: { pos: [DX + 6, 8, DZ + 17], look: [DX + 2, 2, DZ] } })
    .add({ t0: T0(2), from: { pos: [DX + 16, 5, DZ + 15], look: [DX, 2, DZ] }, to: { pos: [DX - 6, 3, DZ + 11], look: [DX - 2, 1.5, DZ] }, drift: 0.3 })
    .add({ t0: T0(4), from: { pos: [MX + 40, 1.6, MZ + 2], look: [MX + 2, 4.5, MZ + 2] }, to: { pos: [MX + 10, 2.6, MZ + 38], look: [MX + 2, 4.5, MZ + 4] }, ease: ease.linear, drift: 0.3, push: 0.08 })
    .add({ t0: T0(6), orbit: { center: [FX, 0, FZ], radius: 14, radius2: 10, height: 4.5, height2: 6.5, a0: 1.1, a1: -0.4, lookY: 1.2 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [DX + 14, 3, DZ + 12], look: [DX + 2, 2, DZ] }, to: { pos: [DX - 6, 5, DZ + 10], look: [DX, 2.5, DZ] } })
    .add({ t0: T0(8), from: { pos: [DX - 20, 3, DZ + 23], look: [DX, 5, DZ] }, to: { pos: [DX + 8, 2.5, DZ + 19], look: [DX, 5.5, DZ] }, drift: 0.3 })
    .add({ t0: T0(10), orbit: { center: [DX + 3, 0, DZ], radius: 16, radius2: 12, height: 3.5, height2: 5, a0: Math.PI / 2 + 1.05, a1: Math.PI / 2 - 0.6, lookY: 4.5 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 95, radius2: 70, height: 18, height2: 42, a0: 0.9, a1: -0.4, lookY: 4 }, push: 0 })
    .add({ t0: T0(12), from: { pos: [-26, 5, EB + 30], look: [-2, 2, EB] }, to: { pos: [10, 4, EB + 23], look: [4, 2, EB] }, drift: 0.2 })
    .add({ t0: T0(13), from: { pos: [oA[0], 26, oA[1]], look: [passA.x, 4, passA.z] }, to: { pos: [passA.x, 8, passA.z], look: [pA2.x, 2, pA2.z] }, push: 0, drift: 0 })
    .add({ t0: T0(14), from: { pos: [pG0.x, 2.4, pG0.z], look: [pG0l.x, 2.0, pG0l.z] }, to: { pos: [pG1.x, 2.6, pG1.z], look: [pG1l.x, 2.0, pG1l.z] }, push: 0, drift: 0 })
    .add({ t0: T0(15), from: { pos: [twx - 18, 4, twz + 12], look: [twx, 4.5, twz] }, to: { pos: [twx - 10, 9, twz + 9], look: [twx, 5.5, twz] }, drift: 0.4 })
    .add({ t0: T0(16), from: { pos: [gwx + gOut.x * 9 + 4, WH + 3.5, gwz + gOut.z * 9], look: [gwx, WH + 0.6, gwz] }, to: { pos: [gwx + gOut.x * 5.5 + 1.5, WH + 1.8, gwz + gOut.z * 5.5], look: [gwx, WH + 0.6, gwz] }, push: 0, drift: 0.45 })
    .add({ t0: T0(17), from: { pos: [...(() => { const [x, z] = L.ellAt(0.3, 16); return [x, 13, z]; })()], look: [...(() => { const [x, z] = L.ellAt(0.55, 2); return [x, 9.5, z]; })()] }, to: { pos: [...(() => { const [x, z] = L.ellAt(1.0, 14); return [x, 14, z]; })()], look: [...(() => { const [x, z] = L.ellAt(1.25, 2); return [x, 9.5, z]; })()] }, push: 0, drift: 0 })
    .add({ t0: T0(18), orbit: { center: [-10, 0, 10], radius: 95, radius2: 72, height: 30, height2: 22, a0: 0.25, a1: -0.55, lookY: 2 }, push: 0 })
    .add({ t0: T0(19), from: { pos: [60, 26, 110], look: [0, 8, 0] }, to: { pos: [twx + 14, 15, twz + 16], look: [twx, 9, twz] }, ease: ease.inOut, push: 0, drift: 0.3 });
  void p11x; void p11z;

  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(4), T0(9), T0(13), at(/^six$/i), at(/^11$/), at(/^250$/), at(/^nine$/i), T0(16) + 2.5, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.6, T0(5) + 0.4, T0(7) + 0.8, T0(10) + 0.9, T0(11) + 2.2, T0(11) + 3.4, T0(12) + 0.8, T0(15) + 1.6, T0(16) + 3.3, T0(17) + 1.2, T0(18) + 0.6, T0(19) + 0.6, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.8, type: 'thud' }, { t: T0(3) + 0.6, type: 'thud' }, { t: T0(6) + D(6) * 0.45 + 0.7, type: 'thud' }, { t: T0(8) + 1.3, type: 'ding' }, { t: T0(10) + 1.0, type: 'thud' }, { t: T0(16) + 3.3, type: 'thud' }, { t: T0(17) + 0.3, type: 'ding' });

  console.error(`great-zimbabwe: outer ${outer.list.length} blocks, inner ${inner.list.length}, chevrons ${chev.length}`);
  return { director: dir, update: t => { dir.apply(t); updaters.forEach(f => f(t)); }, sfx };
}
