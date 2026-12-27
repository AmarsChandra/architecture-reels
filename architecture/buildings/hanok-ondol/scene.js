// Hanok + ondol — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): the house faces south (+z). Kitchen x[-9.6,-4.8] (earth floor, y=0), heated room (anbang)
// x[-4.8,0] on a stone base (floor top y=1.0, flue channels underneath), maru (raised wooden hall) x[0,4.8].
// Firebox in the kitchen at x=-6, flue channels run +x and slope up, cross trench at x=-0.4, duct to a chimney
// behind the house at (-0.4, -4.6). A snowy village lane at z=60 (hook), a modern apartment district at x=400.
import { instBoxes, withFollow, hudPlace, aimAt, villager, sit, particleCloud, puffs, along,
  latticeTexture, tileTexture, thatchTexture, plankTexture, jangpanTexture, hipRoofGeo } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45 }); sun.shadow.camera.updateProjectionMatrix();
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4) => { const w = W.find(x => x.s >= T0(i) - 0.05 && re.test(x.w)); return w && w.s < (S[i + 1] ? S[i + 1].t0 : END) ? w.s : T0(i) + d; };
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const sidx = t => { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 1e-6) k = i; return k; };

  // ---------------- key word times ----------------
  const wFreezing = wAt(/freezing/i, 0), wSticky = wAt(/sticky/i, 0, 1.6);
  const wSmoke2 = wAt(/smoke/i, 2, 0.9), wOne2 = wAt(/^one/i, 2, 2.4);
  const wMove = wAt(/move/i, 3, 1.0), wCook = wAt(/cook/i, 3, 2.4);
  const wChannels4 = wAt(/channels/i, 4, 1.6), wFloor4 = wAt(/floor/i, 4, 2.6);
  const wChimney5 = wAt(/chimney/i, 5, 1.0), wRadiator = wAt(/radiator/i, 5, 3.2);
  const wOndol = wAt(/owned|ondol|on/i, 6, 0.3), wSleep = wAt(/sleep/i, 6, 2.2);
  const wLazy = wAt(/lazy/i, 7, 0.8), wPour = wAt(/pour/i, 7, 1.8);
  const wFix = wAt(/fix/i, 8, 0.3), wSlope = wAt(/slope/i, 8, 1.4), wDrifts = wAt(/drifts/i, 8, 3.2);
  const wNights = wAt(/nights/i, 9, 2.4);
  const wSlabs = wAt(/slabs/i, 10, 1.8), wClay = wAt(/clay/i, 10, 2.8);
  const wNight11 = wAt(/night/i, 11, 2.4);
  const wSummer = wAt(/summer/i, 12, 1.0), wUseless = wAt(/useless/i, 12, 3.4);
  const wMaru = wAt(/maru|ma/i, 13, 0.6), wBreezes = wAt(/breezes/i, 13, 2.0);
  const wEaves = wAt(/eaves/i, 14, 2.4), wStretch = wAt(/stretch/i, 14, 0.5);
  const wWinter15 = wAt(/winter/i, 15, 1.6), w29 = wAt(/29|twenty/i, 15, 2.4);
  const wChim16 = wAt(/chimney/i, 16, 2.0), wLit = wAt(/right/i, 16, 2.3) - 0.1;
  const wPaper = wAt(/paper/i, 17, 1.8), wBreathe = wAt(/breathe/i, 17, 3.8);
  const w2000 = wAt(/2|two/i, 18, 0.6), wApart = wAt(/apartment/i, 18, 3.0);
  const wSoot = wLit + 0.3;

  // ---------------- palette ----------------
  const C = {
    snow: new THREE.Color(0xeef2f6), grass: new THREE.Color(0x93b866), yard: new THREE.Color(0xd9c7a0),
    plaster: 0xf1ebdd, wood: 0x6e4528, woodL: 0x9a6a40, stone: 0x9d9a92, stoneD: 0x77736c, clay: 0xa9784c, char: 0x2a2624,
  };

  // ---------------- ground + landscape ----------------
  const groundMat = kit.mat(0xffffff, { unique: true });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), groundMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const yardMat = kit.mat(0xffffff, { unique: true });
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(30, 22), yardMat); yard.rotation.x = -Math.PI / 2; yard.position.set(-3, 0.01, 1); yard.receiveShadow = true; scene.add(yard);
  const mountMat = kit.mat(0xffffff, { unique: true, roughness: 1 });
  const rM = rng(21);
  for (let k = 0; k < 26; k++) {
    const a = k / 26 * Math.PI * 2 + rM() * 0.2, R = 230 + rM() * 120, h = 50 + rM() * 70;
    const m = new THREE.Mesh(new THREE.ConeGeometry(60 + rM() * 50, h, 7), mountMat); m.position.set(Math.sin(a) * R, h / 2 - 2, Math.cos(a) * R); m.rotation.y = rM() * 3; scene.add(m);
  }
  // trees: trunk + bare branches + leafy crown (crown scales with summer)
  const crownMat = kit.mat(0x6f9e4f, { unique: true }), trunkMat = kit.mat(0x6b5038);
  const trees = [];
  const mkTree = (x, z, s = 1, fruit = false) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.4, 6), trunkMat); tr.position.y = 1.2; tr.castShadow = true; g.add(tr);
    for (let b = 0; b < 4; b++) { const a = b * 1.6; kit.rod(g, [0, 2.1, 0], [Math.cos(a) * 1.1, 3.4 + (b % 2) * 0.4, Math.sin(a) * 1.1], 0.06, 0x6b5038); }
    const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 0), crownMat); cr.position.y = 3.4; cr.castShadow = true; g.add(cr);
    const fr = [];
    if (fruit) for (let f = 0; f < 10; f++) { const a = f * 2.4; const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), kit.mat(0xf07a1a, { emissive: 0x6a2a00, emissiveIntensity: 0.4 })); m.position.set(Math.cos(a) * (0.9 + (f % 3) * 0.3), 2.6 + (f % 4) * 0.35, Math.sin(a) * (0.9 + (f % 2) * 0.4)); g.add(m); fr.push(m); }
    trees.push({ g, cr, fr }); return g;
  };

  // ---------------- textures / materials ----------------
  const latDark = latticeTexture({ paper: false }), latPaper = latticeTexture({ paper: true });
  const doorDarkMat = new THREE.MeshStandardMaterial({ map: latDark, roughness: 0.9 });
  const doorPaperMat = new THREE.MeshStandardMaterial({ map: latPaper, roughness: 0.9, emissive: 0xffe2a8, emissiveIntensity: 0 });
  const tileTex = tileTexture(), thatchTex = thatchTexture(), plankTex = plankTexture(), jangTex = jangpanTexture();
  const thatchMat = new THREE.MeshStandardMaterial({ map: thatchTex, roughness: 1, side: THREE.DoubleSide, flatShading: true });
  const snowRoofMat = new THREE.MeshStandardMaterial({ color: 0xf3f6f9, roughness: 1, side: THREE.DoubleSide, flatShading: true });
  const tileMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.8, side: THREE.FrontSide, flatShading: true });
  const tileMat2 = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.8, side: THREE.DoubleSide, flatShading: true });
  const plankMat = new THREE.MeshStandardMaterial({ map: plankTex, roughness: 0.85 });
  const jangMat = new THREE.MeshStandardMaterial({ map: jangTex, roughness: 0.6, emissive: 0xff7a1a, emissiveIntensity: 0 });

  // ---------------- choga (thatched hut) builder ----------------
  const hutRoofGeo = hipRoofGeo({ halfLen: 4.2, D: 3.0, ridgeY: 4.3, eaveY: 2.3, round: 0.35, nx: 24, nz: 12 });
  const roofMeshes = [];   // {m} for snow/thatch swap
  const hut = (x, z, ry = 0, s = 1) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); scene.add(g);
    kit.box(g, [6.4, 0.35, 4.4], C.stone, [0, 0, 0]);
    kit.box(g, [6, 2.1, 4], C.plaster, [0, 0.35, 0]);
    for (const px of [-3, -1, 1, 3]) for (const pz of [-2, 2]) kit.box(g, [0.2, 2.1, 0.2], C.wood, [px, 0.35, pz]);
    kit.box(g, [6.1, 0.18, 4.1], C.wood, [0, 2.3, 0]);
    for (const px of [-1.8, 0.4]) { const d = kit.box(g, [1.0, 1.5, 0.08], 0, [px, 0.5, 2.03], { material: doorDarkMat }); d.castShadow = false; }
    const r = new THREE.Mesh(hutRoofGeo, snowRoofMat); r.castShadow = true; g.add(r); roofMeshes.push(r);
    kit.box(g, [0.5, 1.6, 0.5], C.stone, [3.6, 0, -1.8]);
    return g;
  };

  // ---------------- village lane (hook, z = 60) ----------------
  const LZ = 60;
  for (let k = -7; k <= 7; k++) {
    hut(k * 10 + 2, LZ - 8.5, 0, 0.95);
    hut(k * 10 - 3, LZ + 8.5, Math.PI, 0.95);
  }
  // stone walls along the lane (individual stones = detail close to camera)
  const stones = [], rS = rng(8);
  for (const side of [-1, 1]) for (let x = -80; x < 80; x += 0.62) for (let l = 0; l < 3; l++) {
    const w = 0.45 + rS() * 0.3, h = 0.34 + rS() * 0.12;
    stones.push({ p: [x + (l % 2) * 0.3, 0.2 + l * 0.38, LZ + side * 3.2 + (rS() - 0.5) * 0.08], s: [w, h, 0.5], ry: (rS() - 0.5) * 0.3, c: [0x8f8b83, 0xa6a198, 0x7c776f, 0xb3ada2][Math.floor(rS() * 4)] });
  }
  instBoxes(scene, kit.mat(0xffffff, { unique: true }), stones);
  const capSnow = []; for (const side of [-1, 1]) for (let x = -80; x < 80; x += 4) capSnow.push({ p: [x + 2, 1.28, LZ + side * 3.2], s: [4.02, 0.14, 0.62] });
  const capSnowM = instBoxes(scene, kit.mat(0xf6f8fa), capSnow, false);
  const laneTrees = []; for (let k = -6; k <= 6; k++) laneTrees.push(mkTree(k * 12 + 5, LZ + (k % 2 ? 5.2 : -5.2), 0.9));
  const laneFolk = [];
  for (let k = 0; k < 12; k++) {
    const v = villager(kit, scene, [0, 0, 0], [0xf1ede2, 0x3c4a66, 0xd8d0c0, 0x7a3f35][k % 4], k * 0.7, { skirt: k % 3 === 1, hat: k % 3 === 0 });
    laneFolk.push({ v, x0: -60 + k * 11, dir: k % 2 ? 1 : -1, z: LZ + (k % 2 ? 1.1 : -1.0) });
  }
  // ox + cart
  const ox = new THREE.Group(); scene.add(ox);
  kit.box(ox, [2.0, 1.0, 0.9], 0x7a5232, [0, 0.8, 0]); kit.box(ox, [0.7, 0.6, 0.55], 0x7a5232, [1.25, 1.15, 0]);
  kit.box(ox, [0.08, 0.3, 0.6], 0xe8e0cc, [1.3, 1.55, 0]);
  const oxLegs = []; for (const [dx, dz] of [[0.75, 0.3], [0.75, -0.3], [-0.75, 0.3], [-0.75, -0.3]]) { const p = new THREE.Group(); p.position.set(dx, 0.8, dz); ox.add(p); kit.box(p, [0.18, 0.8, 0.18], 0x5a3a22, [0, -0.8, 0]); oxLegs.push(p); }
  kit.box(ox, [2.4, 0.15, 1.6], C.woodL, [-2.6, 0.9, 0]); kit.box(ox, [2.4, 0.5, 0.1], C.woodL, [-2.6, 1.0, 0.8]); kit.box(ox, [2.4, 0.5, 0.1], C.woodL, [-2.6, 1.0, -0.8]);
  kit.box(ox, [1.8, 0.6, 1.2], 0xcfa86a, [-2.6, 1.05, 0]);
  for (const dz of [0.85, -0.85]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.1, 12), kit.mat(C.wood)); wh.rotation.x = Math.PI / 2; wh.position.set(-2.6, 0.55, dz); ox.add(wh); }

  // ---------------- the house ----------------
  const house = new THREE.Group(); scene.add(house);
  const frontG = new THREE.Group(); house.add(frontG);           // front walls: hidden in cutaways
  // stone base under the heated room + front terrace
  kit.box(house, [5.0, 0.4, 5.2], C.stone, [-2.4, 0, 0]);
  kit.box(house, [14.6, 0.32, 1.1], C.stoneD, [-2.4, 0, 3.15]);      // front step/terrace
  // perimeter foundation walls of the heated room (y 0.4..0.95)
  const perimBack = kit.box(house, [4.8, 0.55, 0.2], C.stoneD, [-2.4, 0.4, -2.3]);
  const perimFront = kit.box(house, [4.8, 0.55, 0.2], C.stoneD, [-2.4, 0.4, 2.3]);
  kit.box(house, [0.2, 0.55, 4.8], C.stoneD, [-4.7, 0.4, 0]); kit.box(house, [0.2, 0.55, 4.8], C.stoneD, [-0.1, 0.4, 0]);
  // flue channels (gorae): 5 rows; ridges between; sloped channel bottoms; glow segments
  const ROWS = [-1.6, -0.8, 0, 0.8, 1.6], XA = -4.4, XB = -0.7, YA = 0.42, YB = 0.76, NSEG = 8;
  const bottomY = x => lerp(YA, YB, clamp((x - XA) / (XB - XA)));
  const slopeA = Math.atan2(YB - YA, XB - XA);
  const ridgeList = [];
  for (const rz of [-2.0, -1.2, -0.4, 0.4, 1.2, 2.0]) ridgeList.push({ p: [-2.55, 0.64, rz], s: [3.9, 0.48, 0.3], c: rz > 0.1 ? 0x8a857c : 0x8f8a80 });
  const ridgesBack = instBoxes(house, kit.mat(0xffffff, { unique: true }), ridgeList.filter(r => r.p[2] < 0.1));
  const ridgesFront = instBoxes(house, kit.mat(0xffffff, { unique: true }), ridgeList.filter(r => r.p[2] > 0.1));
  const chanBack = new THREE.Group(), chanFront = new THREE.Group(); house.add(chanBack, chanFront);
  ROWS.forEach(rz => {
    const g = rz > 0.1 ? chanFront : chanBack;
    const len = Math.hypot(XB - XA, YB - YA);
    const b = kit.box(g, [len, 0.08, 0.5], 0x4a3f36, [0, 0, 0], { center: true });
    b.position.set((XA + XB) / 2, (YA + YB) / 2 - 0.04, rz); b.rotation.z = slopeA;
  });
  const glowList = [];
  ROWS.forEach((rz, ri) => { for (let s = 0; s < NSEG; s++) { const x = XA + (s + 0.5) / NSEG * (XB - XA); glowList.push({ p: [x, bottomY(x) + 0.02, rz], s: [(XB - XA) / NSEG - 0.03, 0.03, 0.36], rz: slopeA, ri, x }); } });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const glowM = instBoxes(house, glowMat, glowList.map(g => ({ ...g, c: 0x3a2a20 })), false);
  const glowCol = new THREE.Color();
  const setGlow = (fn) => { glowList.forEach((g, i) => { const k = fn(g); glowM.setColorAt(i, glowCol.setRGB(lerp(0.23, 1.0, k), lerp(0.16, 0.55, k), lerp(0.12, 0.12, k))); }); glowM.instanceColor.needsUpdate = true; };
  // cross trench (gaejari) + duct to the chimney
  kit.box(house, [0.4, 0.1, 4.4], 0x2f2823, [-0.4, 0.4, 0]);
  const CHX = -0.4, CHZ = -4.6, CHTOP = 3.1;
  kit.box(house, [0.5, 0.35, 2.4], C.stoneD, [CHX, 0, -3.4]);       // buried duct (visible as a low hump)
  const chimney = new THREE.Group(); chimney.position.set(CHX, 0, CHZ); house.add(chimney);
  kit.box(chimney, [0.75, 0.5, 0.75], C.stone, [0, 0, 0]);
  const chBody = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, CHTOP - 0.5, 8), kit.mat(0xb49a7a)); chBody.position.y = 0.5 + (CHTOP - 0.5) / 2; chBody.castShadow = true; chimney.add(chBody);
  for (let k = 0; k < 6; k++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 5, 10), kit.mat(0x8a735a)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.8 + k * 0.4; chimney.add(ring); }
  kit.box(chimney, [0.8, 0.08, 0.8], 0x4b4f55, [0, CHTOP + 0.15, 0]);
  for (const s of [-1, 1]) { const p = kit.box(chimney, [0.08, 0.2, 0.08], 0x4b4f55, [0.3 * s, CHTOP, 0.3 * s]); p.castShadow = false; }

  // floor layers of the heated room
  const FX0 = -4.6, FX1 = -0.2, FZ0 = -2.2, FZ1 = 2.2;
  const earthFloor = kit.box(house, [FX1 - FX0, 0.55, FZ1 - FZ0], 0x9b7b58, [(FX0 + FX1) / 2, 0.45, 0]);
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0xcfc6b6, transparent: true, opacity: 0.22, depthWrite: false, emissive: 0xff7a1a, emissiveIntensity: 0 });
  const ghost = new THREE.Mesh(new THREE.BoxGeometry(FX1 - FX0, 0.12, FZ1 - FZ0), ghostMat); ghost.position.set((FX0 + FX1) / 2, 0.94, 0); house.add(ghost);
  const ghostFrontMat = ghostMat;
  // stone slabs (gudeuljang) dropped in S10
  const slabs = [], rSl = rng(31);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
    const x = FX0 + (i + 0.5) * (FX1 - FX0) / 7, z = FZ0 + (j + 0.5) * (FZ1 - FZ0) / 7;
    const m = kit.box(house, [(FX1 - FX0) / 7 - 0.04, 0.07, (FZ1 - FZ0) / 7 - 0.04], [0x8e8a82, 0x9d988f, 0x85817a][Math.floor(rSl() * 3)], [x, 0.88, z]);
    m.userData.y0 = m.position.y; m.userData.d = (i + j * 0.6 + rSl() * 1.5); slabs.push(m);
  }
  const clay = kit.box(house, [FX1 - FX0, 0.05, FZ1 - FZ0], C.clay, [0, 0.95, 0]);
  clay.geometry = clay.geometry.clone(); clay.geometry.translate((FX1 - FX0) / 2, 0, 0); clay.position.x = FX0;
  const floorTop = new THREE.Mesh(new THREE.BoxGeometry(FX1 - FX0, 0.02, FZ1 - FZ0), jangMat); floorTop.position.set((FX0 + FX1) / 2, 1.0, 0); floorTop.receiveShadow = true; house.add(floorTop);
  jangTex.repeat.set(3, 3);

  // posts + walls of the heated room
  const post = (g, x, z, y0 = 0.4, y1 = 3.5) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, y1 - y0, 8), kit.mat(C.wood)); m.position.set(x, (y0 + y1) / 2, z); m.castShadow = true; g.add(m); return m; };
  for (const x of [-4.8, -2.4, 0]) post(house, x, -2.4);
  for (const x of [-4.8, -2.4, 0]) post(frontG, x, 2.4);
  for (const z of [0]) { post(house, -4.8, z); post(house, 0, z, 0.4, 3.5); }
  kit.box(house, [4.8, 2.3, 0.14], C.plaster, [-2.4, 1.0, -2.4]);         // back wall
  kit.box(house, [4.8, 0.22, 0.24], C.wood, [-2.4, 3.3, -2.4]);
  kit.box(house, [0.14, 2.3, 4.8], C.plaster, [-4.8, 1.0, 0]);            // wall to the kitchen
  kit.box(house, [0.24, 0.22, 4.8], C.wood, [-4.8, 3.3, 0]);
  const sideWall = kit.box(house, [0.14, 2.3, 4.8], C.plaster, [0, 1.0, 0]);  // wall to the maru
  kit.box(house, [0.24, 0.22, 4.8], C.wood, [0, 3.3, 0]);
  // front: lattice doors (4 panels) + sill + lintel
  kit.box(frontG, [4.8, 0.22, 0.24], C.wood, [-2.4, 3.3, 2.4]);
  kit.box(frontG, [4.8, 0.12, 0.2], C.wood, [-2.4, 0.96, 2.4]);
  kit.box(frontG, [4.8, 0.3, 0.14], C.plaster, [-2.4, 3.0, 2.4]);
  const doors = [];
  for (let k = 0; k < 4; k++) {
    const x = -4.8 + 0.6 + k * 1.2;
    const d = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.95, 0.06), doorDarkMat); d.position.set(x, 1.05 + 0.975, 2.42); frontG.add(d);
    const pp = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 1.9), doorPaperMat); pp.position.set(x, 2.025, 2.46); frontG.add(pp); pp.visible = false;
    doors.push({ d, pp });
  }
  const glowBehind = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.0), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 1 })); glowBehind.position.set(-2.4, 2.0, 2.3); frontG.add(glowBehind); glowBehind.visible = false;

  // kitchen (buok): earth floor, back + end walls, hearth with firebox + cauldron
  kit.box(house, [4.8, 0.04, 4.8], 0x8a6e52, [-7.2, 0, 0]);
  kit.box(house, [4.8, 3.4, 0.14], C.plaster, [-7.2, 0, -2.4]);
  kit.box(house, [0.14, 3.4, 4.8], C.plaster, [-9.6, 0, 0]);
  for (const [x, z] of [[-9.6, -2.4], [-7.2, -2.4], [-9.6, 2.4], [-9.6, 0]]) post(house, x, z, 0, 3.5);
  for (const x of [-9.6, -7.2]) post(frontG, x, 2.4, 0, 3.5);
  kit.box(house, [4.8, 0.22, 0.24], C.wood, [-7.2, 3.3, -2.4]);
  kit.box(frontG, [4.8, 0.22, 0.24], C.wood, [-7.2, 3.3, 2.4]);
  kit.box(frontG, [2.2, 3.3, 0.12], C.plaster, [-8.5, 0, 2.4]);
  const kDoor = kit.box(frontG, [1.4, 2.3, 0.1], 0, [-6.5, 0, 2.42], { material: plankMat });
  const hearth = new THREE.Group(); house.add(hearth);
  kit.box(hearth, [1.3, 0.85, 2.4], 0xb08a62, [-5.45, 0, 0]);
  kit.box(hearth, [0.06, 0.45, 0.7], 0x140d0a, [-6.11, 0.1, 0]);           // firebox mouth (agungi)
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), kit.mat(0x1f1f22, { metalness: 0.4, roughness: 0.5 }));
  pot.position.set(-5.45, 0.98, 0); pot.castShadow = true; hearth.add(pot);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.08, 14), kit.mat(0x2a2a2e, { metalness: 0.4, roughness: 0.5 })); lid.position.set(-5.45, 0.99, 0); hearth.add(lid);
  kit.box(hearth, [0.1, 0.12, 0.1], 0x2a2a2e, [-5.45, 1.03, 0]);
  const wood = [], rW = rng(4);
  for (let k = 0; k < 14; k++) wood.push({ p: [-9.0 + rW() * 0.3, 0.12 + Math.floor(k / 4) * 0.2, -1.8 + (k % 4) * 0.25], s: [1.2, 0.18, 0.18], c: 0x8a6440 });
  instBoxes(house, kit.mat(0xffffff, { unique: true }), wood);
  const jar = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 9), kit.mat(0x5a3a26)); jar.scale.set(1, 1.2, 1); jar.position.set(-8.7, 0.5, 1.4); jar.castShadow = true; house.add(jar);

  // fire: logs + flickering flames. userData.set(t, strength)
  const mkFire = (s = 1) => {
    const g = new THREE.Group(); g.scale.setScalar(s); scene.add(g);
    for (let k = 0; k < 3; k++) { const l = kit.box(g, [0.8, 0.12, 0.12], 0x4a3020, [0, 0.06, 0], { center: true }); l.rotation.y = k * 1.05; }
    const fl = [];
    for (let k = 0; k < 4; k++) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.22 - k * 0.03, 0.8 - k * 0.1, 6), new THREE.MeshBasicMaterial({ color: [0xff6a1a, 0xff9a2a, 0xffc94a, 0xfff0a0][k] }));
      m.position.set(Math.cos(k * 2) * 0.1 * (k > 0), 0.4, Math.sin(k * 2) * 0.1 * (k > 0)); g.add(m); fl.push(m);
    }
    g.userData.set = (t, k) => fl.forEach((m, i) => { const f = k * (0.75 + 0.35 * Math.sin(t * (13 + i * 3) + i) + 0.12 * Math.sin(t * 29 + i * 2)); m.scale.set(Math.max(0.01, k), Math.max(0.01, f), Math.max(0.01, k)); m.position.y = 0.12 + 0.35 * f; m.visible = k > 0.02; });
    return g;
  };
  const roomFire = mkFire(1.1);
  const boxFire = mkFire(0.6);
  const fireLight = new THREE.PointLight(0xff8a3a, 0, 9, 1.6); scene.add(fireLight);
  const warmDisc = new THREE.Mesh(new THREE.CircleGeometry(1.2, 24), new THREE.MeshBasicMaterial({ color: 0xffa64a, transparent: true, opacity: 0.45, depthWrite: false }));
  warmDisc.rotation.x = -Math.PI / 2; warmDisc.position.set(-2.4, 1.0 + 0.012, 0); house.add(warmDisc);
  const frostMat = new THREE.MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.0, depthWrite: false });
  const frosts = [[-4.2, -1.8], [-0.6, -1.8], [-4.2, 1.8], [-0.6, 1.8]].map(([x, z]) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.8, 16), frostMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 1.0 + 0.011, z); house.add(m); return m; });

  // maru (S13): stone footings, short posts, plank floor, back frame, front posts
  const maru = new THREE.Group(); house.add(maru);
  const maruFloor = new THREE.Group(); maru.add(maruFloor);
  for (const x of [0.15, 2.4, 4.65]) for (const z of [-2.3, 0, 2.3]) { kit.box(maru, [0.5, 0.3, 0.5], C.stone, [x, 0, z]); kit.box(maruFloor, [0.18, 0.62, 0.18], C.wood, [x, 0.3, z]); }
  plankTex.repeat.set(1, 6);
  const mf = kit.box(maruFloor, [4.8, 0.1, 4.8], 0, [2.4, 0.9, 0], { material: plankMat });
  for (const z of [-2.3, 2.3]) kit.box(maruFloor, [4.8, 0.14, 0.18], C.wood, [2.4, 0.82, z]);
  const maruTop = new THREE.Group(); maru.add(maruTop);
  for (const x of [2.4, 4.8]) { post(maruTop, x, -2.4, 1.0, 3.5); post(maruTop, x, 2.4, 1.0, 3.5); }
  kit.box(maruTop, [4.8, 0.22, 0.24], C.wood, [2.4, 3.3, -2.4]); kit.box(maruTop, [4.8, 0.22, 0.24], C.wood, [2.4, 3.3, 2.4]);
  kit.box(maruTop, [0.24, 0.22, 4.8], C.wood, [4.8, 3.3, 0]);
  for (const x of [1.2, 3.6]) { const bd = kit.box(maruTop, [0.9, 1.6, 0.06], 0, [x + 0.55, 1.0, -2.38], { material: plankMat }); bd.rotation.y = 1.2; }
  const windM = [];
  const windMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
  for (let k = 0; k < 26; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1.6), windMat); house.add(m); windM.push(m); }

  // roofs: thatch over kitchen + room (S0-S13), tiled hip roof with deep curved eaves (S14+)
  const thatch = new THREE.Mesh(hipRoofGeo({ cx: -4.8, halfLen: 5.6, D: 3.2, ridgeY: 5.0, eaveY: 3.2, round: 0.4, nx: 30, nz: 14 }), snowRoofMat); thatch.castShadow = true; house.add(thatch);
  const roofArgs = { cx: -2.4, halfLen: 8.6, ridgeY: 6.2, nx: 72, nz: 28 };
  const deepGeo = hipRoofGeo({ ...roofArgs, D: 4.0, eaveY: 3.4, p: 1.8, lift: 1.1, edgeLift: 0.25, flare: 0.12 });
  const shortGeo = hipRoofGeo({ ...roofArgs, D: 2.7, eaveY: 3.8, p: 1.0, lift: 0, edgeLift: 0, flare: 0 });
  const tileGeo = shortGeo.clone();
  tileGeo.morphAttributes.position = [deepGeo.getAttribute('position').clone()];
  const tileRoof = new THREE.Mesh(tileGeo, tileMat); tileRoof.castShadow = true; tileRoof.morphTargetInfluences = [0]; house.add(tileRoof);
  const under = new THREE.Mesh(tileGeo, new THREE.MeshStandardMaterial({ color: 0x8a5a34, roughness: 0.9, side: THREE.BackSide, flatShading: true })); under.morphTargetInfluences = tileRoof.morphTargetInfluences; tileRoof.add(under);
  const ridgeCap = kit.box(house, [17.2 - 8, 0.35, 0.45], 0x3c3f44, [-2.4, 6.1, 0]);
  const EAVE_Z = 4.0, EAVE_Y = 3.4 + 0.25;

  // compound: stone wall, gate, jar terrace, persimmon tree, other houses
  const cw = [], rC = rng(12);
  const wallRun = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.6); for (let i = 0; i < n; i++) for (let l = 0; l < 3; l++) { const k = (i + 0.5 + (l % 2) * 0.4) / n; cw.push({ p: [lerp(x0, x1, k), 0.2 + l * 0.36, lerp(z0, z1, k)], s: [0.55, 0.36, 0.5], ry: Math.atan2(-(z1 - z0), x1 - x0) + (rC() - 0.5) * 0.3, c: [0x8f8b83, 0xa6a198, 0x7c776f][Math.floor(rC() * 3)] }); } };
  wallRun(-17, -9, 12, -9); wallRun(12, -9, 12, 12); wallRun(-17, -9, -17, 12); wallRun(-17, 12, -5, 12); wallRun(1, 12, 12, 12);
  instBoxes(scene, kit.mat(0xffffff, { unique: true }), cw);
  for (const x of [-5, 1]) kit.box(scene, [0.4, 2.6, 0.4], C.wood, [x, 0, 12]);
  const gateRoof = new THREE.Mesh(hipRoofGeo({ cx: -2, cz: 12, halfLen: 3.8, D: 1.2, ridgeY: 3.6, eaveY: 2.6, p: 1.6, lift: 0.4, nx: 20, nz: 8 }), tileMat2); gateRoof.castShadow = true; scene.add(gateRoof);
  kit.box(scene, [4, 0.5, 2.4], C.stone, [7.5, 0, -6]);
  for (let k = 0; k < 7; k++) { const j = new THREE.Mesh(new THREE.SphereGeometry(0.34 + (k % 3) * 0.08, 10, 8), kit.mat(0x5a3626, { roughness: 0.5 })); j.scale.set(1, 1.25, 1); j.position.set(6.1 + (k % 4) * 0.9, 0.85, -6.6 + Math.floor(k / 4) * 1.0); j.castShadow = true; scene.add(j); }
  const persimmon = mkTree(-12.5, 5.5, 1.15, true);
  mkTree(-14, 8, 1.0); mkTree(-14.5, -5, 1.1); mkTree(16, -14, 1.3); mkTree(-22, 18, 1.2);
  hut(-28, 4, 0.4); hut(26, 2, -0.3); hut(-26, -22, 0.1); hut(24, -24, -0.2); hut(2, -30, 0);

  // ---------------- people at the house ----------------
  const fam = [
    villager(kit, house, [-3.4, 1.0, 0.7], 0xf1ede2, 0, { hat: false }),
    villager(kit, house, [-1.5, 1.0, 0.9], 0x7a3f35, 1.1, { skirt: true }),
    villager(kit, house, [-2.6, 1.0, -1.1], 0x3c4a66, 2.0, {}),
  ];
  fam[0].rotation.y = -0.6; fam[1].rotation.y = Math.PI + 0.5; fam[2].rotation.y = Math.PI / 2;
  fam.forEach(v => sit(v));
  const table = new THREE.Group(); house.add(table); table.position.set(-2.4, 1.0, 0);
  kit.box(table, [0.9, 0.06, 0.6], 0x7a4a2a, [0, 0.3, 0]); for (const [dx, dz] of [[0.38, 0.24], [-0.38, 0.24], [0.38, -0.24], [-0.38, -0.24]]) kit.box(table, [0.06, 0.3, 0.06], 0x6a3e22, [dx, 0, dz]);
  for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.08, 10), kit.mat(0xf4f0e6)); b.position.set(-0.25 + k * 0.25, 0.4, 0); table.add(b); }
  // sleepers (S11): lying villagers under quilts
  const sleepers = [], quilts = [];
  [[-3.6, -0.9], [-2.4, -0.9], [-1.2, -0.9]].forEach(([x, z], k) => {
    const v = villager(kit, house, [x, 1.22, z - 0.6], [0xf1ede2, 0x7a3f35, 0x3c4a66][k], k); v.rotation.set(Math.PI / 2, 0, 0);
    quilts.push(kit.box(house, [0.7, 0.12, 0.45], 0xf6f2ea, [x, 1.0, z + 0.95]));
    sleepers.push(v);
    quilts.push(kit.box(house, [0.9, 0.45, 1.3], [0xd2453a, 0x3f7fc0, 0xe2a83a][k], [x, 1.0, z - 0.05]));
  });
  const cook = villager(kit, house, [-7.1, 0.04, 0.6], 0xf1ede2, 0.4, { skirt: true, pants: 0x7a3f35 });
  cook.rotation.y = 0.1;
  const yardFolk = [0, 1, 2].map(k => { const v = villager(kit, scene, [-8 + k * 4.5, 0, 7.5 - k * 0.6], [0xf1ede2, 0x3c4a66, 0xd8d0c0][k], k * 1.3, { skirt: k === 1, hat: k === 0 }); return v; });
  const fans = yardFolk.map(v => { const f = kit.box(v.userData.arms[0], [0.05, 0.35, 0.3], 0xf6e7c0, [0, -0.75, 0]); return f; });

  // ---------------- Gus ----------------
  const GS = 0.36;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const gusMats = [];
  gus.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.userData.c0 = o.material.color.clone(); gusMats.push(o); } });
  const setSoot = k => gusMats.forEach(o => { if (o.userData.c0.r > 0.85 && o.userData.c0.b < 0.4) { o.material.color.copy(o.userData.c0); return; } o.material.color.copy(o.userData.c0).lerp(new THREE.Color(0x161414), k); });

  // ---------------- smoke + steam systems ----------------
  const chanSmoke = puffs(scene, 70, 0x8c8884);
  const chimSmoke = puffs(scene, 26, 0xb9b6b2);
  const roomSmoke = puffs(scene, 60, 0x8f8c88);
  const backSmoke = puffs(scene, 36, 0x55514d);
  const steam = puffs(scene, 14, 0xffffff);
  const soot = puffs(scene, 30, 0x2a2826);
  const airWisp = puffs(scene, 30, 0xffffff, { geo: new THREE.BoxGeometry(0.06, 0.06, 0.06) });
  const motes = puffs(scene, 40, 0xffa040, { geo: new THREE.OctahedronGeometry(0.05, 0), emissive: 0xff7a1a, ei: 1.2 });
  const refLine = kit.rod(scene, [XA + 0.2, YA + 0.2, 0.3], [XB - 0.2, YA + 0.2, 0.3], 0.015, 0, { material: new THREE.MeshBasicMaterial({ color: 0xffffff }) });
  const rowPath = rz => [[-6.0, 0.3, 0], [-4.6, 0.5, 0], [XA, bottomY(XA) + 0.18, rz], [XB, bottomY(XB) + 0.14, rz], [-0.4, 0.5, rz], [-0.4, 0.45, -2.3], [CHX, 0.35, CHZ], [CHX, CHTOP, CHZ]];
  const rowPaths = ROWS.map(rowPath);

  // ---------------- snow + moon + night sky ----------------
  const snow = particleCloud(scene, 900, [0xffffff, 0xf2f6ff], 5, new THREE.BoxGeometry(0.07, 0.07, 0.07));
  const moon = new THREE.Mesh(new THREE.SphereGeometry(9, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff6d8, fog: false })); moon.position.set(-120, 120, -260); scene.add(moon);
  const nightTex = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 512; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#0d1a3a'); gr.addColorStop(0.6, '#2a3d6a'); gr.addColorStop(1, '#3a4d78'); g.fillStyle = gr; g.fillRect(0, 0, 2, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  let dayBg = null;

  // ---------------- sun-angle props (S15) ----------------
  const RX = 2.4;
  const sumTip = new THREE.Vector3(RX, EAVE_Y - 0.05, EAVE_Z - 0.05);
  const a76 = THREE.MathUtils.degToRad(76), a29 = THREE.MathUtils.degToRad(29);
  const sumFrom = sumTip.clone().add(new THREE.Vector3(0, Math.sin(a76), Math.cos(a76)).multiplyScalar(9));
  const winTo = new THREE.Vector3(RX, 1.0, 0.4);
  const winFrom = winTo.clone().add(new THREE.Vector3(0, Math.sin(a29), Math.cos(a29)).multiplyScalar(11));
  const rayMatS = new THREE.MeshBasicMaterial({ color: 0xffd24a }), rayMatW = new THREE.MeshBasicMaterial({ color: 0xffb03a });
  const raysS = [-0.6, 0, 0.6].map(dx => kit.rod(scene, [sumFrom.x + dx, sumFrom.y, sumFrom.z], [sumTip.x + dx, sumTip.y, sumTip.z], 0.06, 0, { material: rayMatS }));
  const raysW = [-0.6, 0, 0.6].map(dx => kit.rod(scene, [winFrom.x + dx, winFrom.y, winFrom.z], [winTo.x + dx, winTo.y + 0.02, winTo.z], 0.06, 0, { material: rayMatW }));
  const sunS = new THREE.Mesh(new THREE.SphereGeometry(0.6, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffe066 })); sunS.position.copy(sumFrom); scene.add(sunS);
  const sunW = new THREE.Mesh(new THREE.SphereGeometry(0.6, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffa040 })); sunW.position.copy(winFrom); scene.add(sunW);
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.4), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.8, depthWrite: false })); patch.rotation.x = -Math.PI / 2; patch.position.set(RX, 1.0 + 0.02, 0.6); scene.add(patch);
  const shadowStrip = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.4), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.55, depthWrite: false })); shadowStrip.rotation.x = -Math.PI / 2; shadowStrip.position.set(RX, 0.34, 4.6); scene.add(shadowStrip);
  // slope arrow (S8)
  const arrowMat = new THREE.MeshBasicMaterial({ color: 0xffd24a });
  const arrow = kit.rod(scene, [XA + 0.2, bottomY(XA + 0.2) + 0.32, 0.3], [XB - 0.2, bottomY(XB - 0.2) + 0.32, 0.3], 0.035, 0, { material: arrowMat });
  const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.25, 8), arrowMat); arrowHead.position.set(XB - 0.1, bottomY(XB - 0.1) + 0.32, 0.3); arrowHead.rotation.z = -Math.PI / 2 + slopeA; scene.add(arrowHead);

  // ---------------- modern district (S18, x = 400) ----------------
  const CX = 400;
  const city = new THREE.Group(); scene.add(city);
  kit.box(city, [260, 0.05, 14], 0x4a4d52, [CX, 0, 22]);
  for (let x = CX - 120; x < CX + 120; x += 6) kit.box(city, [3, 0.06, 0.25], 0xf2f2f2, [x, 0, 22]);
  const slabsCity = [], heroWin = [];
  const shellMat = new THREE.MeshStandardMaterial({ color: 0xe9e6df, transparent: true, opacity: 1 });
  const FLOORS = 15, FH = 2.8;
  [[0, 0], [-58, -6], [58, -4], [-30, -48], [32, -46], [-90, -40], [92, -42], [0, -90]].forEach(([dx, dz], k) => {
    const g = new THREE.Group(); g.position.set(CX + dx, 0, dz); city.add(g);
    const shell = new THREE.Mesh(new THREE.BoxGeometry(44, FLOORS * FH, 12), k === 0 ? shellMat : kit.mat(0xe4e0d8)); shell.position.y = FLOORS * FH / 2; shell.castShadow = true; shell.receiveShadow = true; g.add(shell);
    for (let f = 1; f <= FLOORS; f++) { kit.box(g, [44.4, 0.25, 12.6], 0xc9c4ba, [0, f * FH - 0.3, 0]); }
    for (let f = 0; f < FLOORS; f++) for (let w = 0; w < 10; w++) { const m = kit.box(g, [2.6, 1.3, 0.1], 0x6f8fa8, [-19.8 + w * 4.4, f * FH + 0.9, 6.02], { roughness: 0.3 }); m.castShadow = false; if (k === 0) heroWin.push(m); }
    slabsCity.push(g);
  });
  const heatList = []; for (let f = 0; f < FLOORS; f++) heatList.push({ p: [CX, f * FH + 0.12, 0], s: [43, 0.18, 11] });
  const heatMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const heatM = instBoxes(city, heatMat, heatList.map(h => ({ ...h, c: 0x553322 })), false); heatM.visible = false;
  const pipeList = []; for (let f = 0; f < FLOORS; f++) for (let p = 0; p < 9; p++) pipeList.push({ p: [CX, f * FH + 0.24, -4.6 + p * 1.15], s: [42, 0.06, 0.12] });
  const pipeM = instBoxes(city, new THREE.MeshBasicMaterial({ color: 0xff7a2a }), pipeList, false); pipeM.visible = false;
  const cityCars = []; for (let k = 0; k < 16; k++) cityCars.push({ c: kit.car(city, [0, 0, 0], style.PALETTE.cars[k % 7], 0), x0: k * 17, lane: k % 2 });
  const cityFolk = []; for (let k = 0; k < 14; k++) cityFolk.push({ v: villager(kit, city, [0, 0, 0], [0x2f3f66, 0x9a4a3a, 0x3a5a3a, 0xd8d0c0][k % 4], k, { pants: 0x2a2a2e }), x0: k * 9, dir: k % 2 ? 1 : -1 });
  for (let k = 0; k < 10; k++) mkTree(CX - 110 + k * 24, 13.5, 0.9);

  // ---------------- HUD overlays ----------------
  const hud = [];
  const addHud = (text, ox, oy, a, b, h = 1.0, color = '#ffffff') => { const s = kit.label(scene, text, [0, 0, 0], h, { color }); hud.push({ s, ox, oy, a, b }); return s; };
  addHud('FREEZING WINTERS', 0, 0.74, wFreezing - 0.05, T1(0) + 0.1, 0.95, '#cfe9ff');
  addHud('STICKY SUMMERS', 0, 0.5, wSticky - 0.05, T1(0) + 0.1, 0.95, '#ffd9b0');
  addHud('SMOKY', 0, 0.74, wSmoke2, T1(2) + 0.1, 1.05, '#e0e0e0');
  addHud('ONE WARM SPOT', 0, -0.68, wOne2 - 0.1, T1(2) + 0.1, 0.95, '#ffd2a0');
  addHud('KITCHEN FIRE', 0, 0.74, wMove + 0.6, T1(3) + 0.1, 1.0, '#ffd2a0');
  addHud('FLUE CHANNELS', 0, 0.74, wChannels4, T1(4) + 0.1, 1.0, '#ffd2a0');
  addHud('CHIMNEY', 0, 0.74, wChimney5, wRadiator - 0.1, 1.0);
  addHud('FLOOR = RADIATOR', 0, 0.74, wRadiator - 0.05, T1(5) + 0.1, 0.95, '#ffc890');
  addHud('ONDOL', 0, 0.72, wOndol - 0.05, T1(6) + 0.1, 1.5, '#ffd9a0');
  addHud('BACKDRAFT!', 0, 0.74, wPour - 0.2, T1(7) + 0.1, 1.1, '#ffd2c2');
  addHud('GENTLE UPHILL SLOPE', 0, 0.74, wSlope - 0.05, T1(8) + 0.1, 0.9, '#fff0a0');
  addHud('FIRE OUT', 0, 0.74, T0(9) + 1.0, T1(9) + 0.1, 1.0, '#cfe9ff');
  addHud('THICK STONE', 0, 0.74, wSlabs - 0.05, T1(10) + 0.1, 0.95);
  addHud('CLAY SEAL', 0, 0.5, wClay - 0.05, T1(10) + 0.1, 0.95, '#ffd2a0');
  addHud('WARM ALL NIGHT', 0, 0.74, wNight11 - 0.6, T1(11) + 0.1, 0.95, '#ffc890');
  addHud('HOT + HUMID', 0, 0.74, wSummer + 0.3, T1(12) + 0.1, 1.05, '#ffd2a0');
  addHud('MARU', 0, 0.74, wMaru - 0.05, T1(13) + 0.1, 1.3, '#ffe9c0');
  addHud('DEEP CURVED EAVES', 0, 0.74, wEaves - 0.3, T1(14) + 0.1, 0.9);
  addHud('SUMMER SUN', 0, 0.74, T0(15) + 0.2, T1(15) + 0.1, 0.95, '#fff0a0');
  addHud('WINTER SUN 29°', 0, -0.7, w29 - 0.05, T1(15) + 0.1, 0.95, '#ffd090');
  addHud('MULBERRY PAPER', 0, 0.74, wPaper - 0.05, T1(17) + 0.1, 0.95, '#fff4dc');
  addHud('2,000+ YEARS', 0, 0.74, w2000 - 0.05, T1(18) + 0.1, 1.05, '#ffe2b8');
  addHud('FLOOR HEATING TODAY', 0, 0.5, wApart - 0.05, T1(18) + 0.1, 0.9, '#ffc890');
  addHud('HANOK + ONDOL', 0, 0.74, T0(19) + 0.5, T1(19) + 0.1, 1.2, '#fff4e0');
  addHud('Korea', 0, 0.5, T0(19) + 1.0, T1(19) + 0.1, 0.8, '#ffe2b8');
  const bCough = kit.bubble(scene, 'Cough!', [0, 0, 0], 0.45);
  const bHot = kit.bubble(scene, 'Phew!', [0, 0, 0], 0.7);
  const bGus = kit.bubble(scene, '…cough', [0, 0, 0], 0.32);
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.3);
  const BG = { a: wSoot + 1.0, b: T1(16) + 0.1 }, BN = { a: T0(20) + 0.35, b: 1e9 };

  // ---------------- state per frame ----------------
  const tmpV = new THREE.Vector3();
  let curSi = 0, nightK = 0, summerK = 0, goldK = 0;
  on(t => {
    const si = sidx(t); curSi = si;
    // seasons + time of day
    summerK = si < 12 ? 0 : si === 12 ? prog(t, wSummer - 0.1, 0.9) : 1;
    nightK = si === 9 ? prog(t, T0(9) + 0.2, 1.4) : si === 10 || si === 11 ? 0.62 : 0;
    goldK = prog(t, T0(19) - 0.2, 1.4, ease.inOut);
    setGolden(goldK);
    if (!dayBg) dayBg = scene.background;
    if (si >= 9 && si <= 11 && nightK > 0.5 || si === 10 || si === 11) { if (scene.background !== nightTex) { dayBg = scene.background; scene.background = nightTex; } }
    else if (scene.background === nightTex) scene.background = dayBg;
    hemi.intensity = (1.5 - 0.5 * goldK) * (1 - 0.72 * nightK);
    sun.intensity = 2.6 * (1 - 0.85 * nightK);
    if (scene.background === nightTex) scene.fog.color.set(0x2a3d6a); else scene.fog.color.set(0xf2f6f9).lerp(new THREE.Color(0xffe2b8), goldK);
    moon.visible = scene.background === nightTex;
    groundMat.color.copy(C.snow).lerp(C.grass, summerK);
    yardMat.color.copy(C.snow).lerp(C.yard, summerK);
    mountMat.color.set(0xdfe4ea).lerp(new THREE.Color(0x6f9a5a), summerK);
    capSnowM.visible = summerK < 0.5;
    roofMeshes.forEach(r => (r.material = summerK > 0.5 ? thatchMat : snowRoofMat));
    trees.forEach((tr, k) => { const s = clamp(summerK * 1.3 - (k % 5) * 0.06); kit.popScale(tr.cr, s > 0.01 ? ease.back(s) : 0); tr.fr.forEach(f => (f.visible = goldK > 0.1 || si >= 17)); });

    // sun focus (tight shadow camera around the action)
    const focus = si === 0 ? [(-30 + (t) * 12), LZ] : si === 17 + 1 ? [CX, 0] : [-2, 0];
    sun.target.position.set(focus[0], 0, focus[1]);
    sun.position.set(focus[0] + 120 + 120 * goldK, 200 - 140 * goldK, focus[1] + 140);

    // --- cutaway control ---
    const cutaway = [1, 2, 3, 4, 5, 6, 7, 8, 10, 11].includes(si);
    frontG.visible = !cutaway;
    thatch.visible = si < 14 && !cutaway;
    if (si === 14 || si === 13) { const k = si === 13 ? 0 : prog(t, wStretch - 0.3, 0.6); thatch.visible = k < 1; thatch.scale.y = Math.max(0.01, 1 - k); thatch.material = snowRoofMat === thatch.material && summerK > 0.5 ? thatchMat : thatch.material; }
    if (summerK > 0.5) thatch.material = thatchMat; else thatch.material = snowRoofMat;
    const roofOn = si >= 14;
    tileRoof.visible = roofOn; ridgeCap.visible = roofOn;
    if (roofOn) { const k = si === 14 ? prog(t, wStretch, Math.max(0.6, wEaves - wStretch + 0.5), ease.inOut) : 1; tileRoof.morphTargetInfluences[0] = k; const g = si === 14 ? prog(t, wStretch - 0.3, 0.5, ease.out) : 1; tileRoof.scale.set(1, Math.max(0.01, g), 1); tileRoof.position.y = (1 - g) * 3; ridgeCap.scale.y = Math.max(0.01, g); ridgeCap.position.y = 6.1 - (1 - g) * 2 + 0.0 + (k * 0.0); }
    // maru
    const maruK = si < 13 ? 0 : si === 13 ? prog(t, wMaru - 0.2, 1.0, ease.out) : 1;
    maru.visible = maruK > 0.001; maruFloor.scale.y = Math.max(0.01, maruK); maruTop.scale.y = Math.max(0.01, si === 13 ? prog(t, wMaru + 0.3, 0.9, ease.out) : maruK);
    sideWall.visible = true;

    // floor layers
    const ondolBuilt = si >= 4;
    earthFloor.visible = si <= 3 || si === 0;
    if (si === 3) earthFloor.visible = true;
    const xray = [4, 5, 7].includes(si);
    ghost.visible = xray;
    ghostMat.emissiveIntensity = si === 5 ? 1.6 * prog(t, wRadiator - 0.4, 0.7) : 0;
    ghostMat.opacity = si === 5 ? lerp(0.22, 0.8, prog(t, wRadiator - 0.4, 0.7)) : 0.22;
    const slabsOn = si >= 10 || (si === 9);
    slabs.forEach(m => { if (si < 10) { m.visible = si === 9 || si >= 12 || false; m.position.y = m.userData.y0; return; } const a = T0(10) + 0.2 + m.userData.d * 0.16; const k = si > 10 ? 1 : prog(t, a, 0.4, ease.in); m.visible = t >= a || si > 10; m.position.y = m.userData.y0 + (1 - k) * 2.5; });
    if (si < 9) slabs.forEach(m => (m.visible = false));
    const clayK = si < 10 ? (si === 9 ? 1 : 0) : si === 10 ? prog(t, wClay - 0.1, 0.9, ease.inOut) : 1;
    clay.visible = clayK > 0.01; clay.scale.x = Math.max(0.01, clayK);
    floorTop.visible = (si === 6) || (si === 9) || (si === 10 && t > T1(10) - 0.15) || si >= 11;
    jangMat.emissiveIntensity = si === 6 ? 0.75 + 0.2 * Math.sin(t * 3) : si === 11 ? 0.7 + 0.15 * Math.sin(t * 2.2) : 0;
    jangMat.emissive.set(0xff7a1a);
    // channels visible only once ondol exists
    [ridgesBack, ridgesFront, chanBack, chanFront, glowM].forEach(o => (o.visible = ondolBuilt));
    const section = si === 8;
    ridgesFront.visible = ondolBuilt && !section; chanFront.visible = ondolBuilt; perimFront.visible = !section;
    glowM.visible = ondolBuilt;
    // glow wave
    if (si === 4) { const xf = lerp(XA - 0.3, XB + 0.3, prog(t, wChannels4 - 0.2, 1.6, ease.linear)); setGlow(g => clamp((xf - g.x) / 0.6)); }
    else if (si >= 5 && si <= 8) setGlow(g => 0.75 + 0.25 * Math.sin(t * 4 - g.x * 1.5));
    else if (si === 10) setGlow(g => 0.55 + 0.2 * Math.sin(t * 3 - g.x));
    else setGlow(() => 0);
    // section: hide front half of the floor layers
    if (section) { slabs.forEach(m => (m.visible = false)); }

    // fires
    const roomFireK = si >= 1 && si <= 3 ? (si === 3 ? 1 : 1) : 0;
    let fp = [-2.4, 1.0, 0];
    if (si === 3) { const k = prog(t, wMove, 1.3, ease.inOut); const a = [-2.4, 1.0, 0], b = [-6.12, 0.08, 0]; fp = [lerp(a[0], b[0], k), lerp(a[1], b[1], k) + Math.sin(k * Math.PI) * 0.6, 0]; }
    roomFire.visible = si >= 1 && si <= 3;
    roomFire.position.set(...fp); roomFire.userData.set(t, roomFireK * (si === 3 ? lerp(1.1, 0.75, prog(t, wMove, 1.3)) : 1.1));
    if (si === 3) roomFire.scale.setScalar(lerp(1.1, 0.6, prog(t, wMove, 1.3))); else roomFire.scale.setScalar(1.1);
    const boxOn = si >= 4 && si !== 9 && si !== 11 && si < 12 || si === 16 && t > wLit - 0.2 || si === 9 && t < T0(9) + 1.4;
    boxFire.visible = boxOn; boxFire.position.set(-6.12, 0.08, 0); boxFire.userData.set(t, si === 9 ? 1 - prog(t, T0(9) + 0.2, 1.2) : 1);
    if (si === 3 && t > wMove + 1.3) roomFire.visible = false;
    if (si === 3 && t > wMove + 1.2) { boxFire.visible = true; boxFire.userData.set(t, 1); }
    fireLight.position.set(roomFire.visible ? fp[0] : -6.2, (roomFire.visible ? fp[1] : 0.3) + 0.6, 0.3);
    fireLight.intensity = (roomFire.visible ? 3.0 : boxFire.visible ? 0.9 : 0) * (1 + 0.15 * Math.sin(t * 17));
    warmDisc.visible = si === 2 || si === 1; warmDisc.material.opacity = si === 2 ? 0.35 + 0.15 * prog(t, wOne2 - 0.3, 0.5) + 0.06 * Math.sin(t * 9) : 0.3;
    frostMat.opacity = si === 2 ? 0.55 * prog(t, wOne2 - 0.3, 0.6) : 0;
    frosts.forEach(f => (f.visible = si === 2));

    // family / sleepers / cook
    fam.forEach((v, k) => { v.visible = si === 1 || si === 2 || si === 6; v.userData.body.position.y = -0.62 + (si === 2 ? Math.max(0, Math.sin(t * 11 + k * 2)) * 0.05 * prog(t, wSmoke2, 0.5) : 0); v.userData.arms[0].rotation.z = si === 2 && k === 1 ? -1.4 + Math.sin(t * 10) * 0.4 : si === 6 ? -0.4 + Math.sin(t * 2 + k) * 0.25 : 0; });
    table.visible = si === 6;
    sleepers.forEach(v => (v.visible = si === 11)); quilts.forEach((q, k) => { q.visible = si === 11; q.scale.y = 1 + 0.08 * Math.sin(t * 1.5 + k); });
    cook.visible = si === 3 || si === 7 || si === 4 || si === 5;
    const cw7 = si === 7 && t > T0(7) + 0.3 ? 1 : 0;
    cook.userData.arms.forEach((a, i) => (a.rotation.z = cw7 ? -1.8 + Math.sin(t * 14 + i * 2) * 0.6 : si === 3 ? -0.6 : 0));
    cook.position.set(si === 7 ? -6.9 - (cw7 ? prog(t, T0(7) + 0.3, 2.5) * 1.2 : 0) : -6.9, 0.04, si === 7 ? -1.5 : 0.7);
    cook.rotation.y = si === 7 ? (cw7 ? 2.6 : 0.6) : 0.4;
    yardFolk.forEach((v, k) => { v.visible = si === 12 || si === 19; v.rotation.y = -Math.PI / 2 + 0.4 * (k - 1); const fan = si === 12 && t > wSummer + 0.4; v.userData.arms[0].rotation.x = 0; v.userData.arms[0].rotation.z = fan ? -2.0 + Math.sin(t * 16 + k) * 0.5 : 0; fans[k].visible = si === 12; if (si === 19) { v.position.x = -14 + k * 1.8 + (t - T0(19)) * 0.9; v.position.z = 6.0 + k * 0.5; v.rotation.y = 0; v.userData.walk(t); } else { v.position.x = -8 + k * 4.5; v.position.z = 7.5 - k * 0.6; v.userData.walk(t, false); } });

    // village lane (hook)
    laneFolk.forEach((f, k) => { const x = -70 + (((f.x0 + 70 + f.dir * t * 1.6) % 140) + 140) % 140; f.v.position.set(x, 0, f.z); f.v.rotation.y = f.dir > 0 ? 0 : Math.PI; f.v.userData.walk(t * 1.2); f.v.userData.body.rotation.z = -0.25; f.v.visible = si === 0; });
    ox.visible = si === 0; ox.position.set(-8 + t * 1.6, 0, LZ - 1.6); oxLegs.forEach((l, k) => (l.rotation.z = Math.sin(t * 6 + k * Math.PI / 2 + (k > 1 ? Math.PI : 0)) * 0.4));

    // maru breeze streaks (under + through), S13-S14
    windM.forEach((m, k) => {
      const on13 = (si === 13 && t > wBreezes - 0.4) || si === 14;
      m.visible = on13 && maruK > 0.8;
      const u = ((t * 1.1 + k * 0.137) % 1), lane = k % 2;
      m.position.set(0.5 + ((k * 0.73) % 4.0), lane ? 0.35 + (k % 3) * 0.12 : 1.5 + (k % 4) * 0.35, lerp(5.5, -5.5, u) );
      m.scale.z = 0.6 + 0.6 * Math.sin(u * Math.PI);
    });

    // doors (S17 paper) + night glow (S9)
    doors.forEach((d, k) => { const a = wPaper - 0.4 + k * 0.32; const pk = si > 17 || (si === 17 && t >= a) ? popK(t, si > 17 ? -1 : a, 0.3) : 0; d.pp.visible = pk > 0.01; d.pp.scale.set(Math.max(0.01, pk), Math.max(0.01, pk), 1); });
    doorPaperMat.emissiveIntensity = si === 17 ? 0.25 + 0.1 * Math.sin(t * 3) : si >= 19 ? 0.3 * goldK : 0.1;
    glowBehind.visible = si === 9; glowBehind.material.opacity = 1;
    glowBehind.material.color.setRGB(1, 0.63, 0.25).multiplyScalar(si === 9 ? lerp(1, 0.35, prog(t, T0(9) + 0.4, 2.0)) : 1);

    // sun angle props (S15)
    const s15 = si === 15;
    const sk = prog(t, T0(15) + 0.2, 0.9, ease.out), wk = prog(t, w29 - 0.6, 1.0, ease.out);
    raysS.forEach(r => kit.growRod(r, s15 ? sk : 0)); raysW.forEach(r => kit.growRod(r, s15 ? wk : 0));
    sunS.visible = s15; sunW.visible = s15 && t > w29 - 0.8; patch.visible = s15 && wk > 0.95; shadowStrip.visible = s15 && sk > 0.95;
    sunS.scale.setScalar(1 + 0.1 * Math.sin(t * 6)); sunW.scale.setScalar(1 + 0.1 * Math.sin(t * 6 + 1));
    patch.material.opacity = 0.5 + 0.3 * Math.sin(t * 5);
    arrow.visible = arrowHead.visible = si === 8 && t > wSlope - 0.2;
    if (arrow.visible) kit.growRod(arrow, prog(t, wSlope - 0.2, 0.8, ease.out)); arrowHead.visible = arrow.visible && t > wSlope + 0.5;

    // smoke in channels + chimney
    const flowing = (si >= 4 && si <= 8 && si !== 7) || (si === 7 && t > wFix) || si === 10;
    const flowStart = si === 4 ? wChannels4 - 0.6 : -100;
    chanSmoke.visible = flowing && [4, 5, 8].includes(si);
    chanSmoke.userData.update(t, (i, tt) => {
      const r = si === 8 ? 2 : i % 5, ph = si === 8 ? i / 70 : Math.floor(i / 5) / 14;
      const sp = si === 8 ? 0.16 : 0.22;
      const f = ((tt * sp + ph) % 1);
      const age = tt - flowStart; if (age < f / sp) return null;
      const p = along(rowPaths[r], f * 0.86);
      return [p[0], p[1], p[2], (si === 8 ? 0.2 : 0.17) + 0.05 * Math.sin(i + tt * 3)];
    });
    const chimOn = (si === 5 || si === 4 && t > wChannels4 + 1.6) || si === 9 || (si === 16 && t > wLit) || si === 19 || si === 20 || si === 12 || si === 13 || si === 14;
    chimSmoke.visible = chimOn;
    chimSmoke.userData.update(t, (i, tt) => {
      let f = ((tt * 0.35 + i / 26) % 1);
      let thin = si === 9 ? 1 - prog(tt, T0(9) + 0.6, 2.2) : si >= 12 ? 0.6 : 1;
      if (si === 16) { const age = tt - wLit; if (age < 0) return null; f = ((tt * 0.35 + i / 26) % 1); thin = 1; }
      if (i / 26 > thin) return null;
      return [CHX + f * 1.6 + Math.sin(i * 3 + tt) * 0.2, CHTOP + 0.3 + f * 4.0, CHZ - f * 0.6 + Math.cos(i * 2 + tt) * 0.2, (0.22 + f * 0.7) * (si === 16 ? 1.2 : 1)];
    });
    // room smoke (naive fire)
    roomSmoke.visible = si === 1 || si === 2;
    roomSmoke.userData.update(t, (i, tt) => {
      const born = (si === 1 ? T0(1) : T0(1)) + i * 0.12; if (tt < born) return null;
      const age = tt - born, rise = Math.min(2.4, age * 0.9);
      const spread = Math.min(1, Math.max(0, (age - 2.2) / 3));
      const a = i * 2.39;
      return [-2.4 + Math.cos(a) * (0.2 + spread * 1.9), 1.5 + rise + Math.sin(tt + i) * 0.08, Math.sin(a) * (0.2 + spread * 1.9), 0.3 + spread * 0.35];
    });
    // backdraft
    backSmoke.visible = si === 7;
    backSmoke.userData.update(t, (i, tt) => {
      const born = T0(7) + 0.15 + i * 0.075; if (tt < born) return null;
      const age = tt - born, f = Math.min(1, age / 2.2);
      return [-6.15 - f * 2.2 - Math.sin(i) * 0.4 * f, 0.35 + f * 1.8 + Math.sin(i * 1.7) * 0.5 * f + Math.sin(tt * 3 + i) * 0.08, Math.sin(i * 2.3) * 1.1 * f + f * 0.6, 0.18 + f * 0.55];
    });
    // steam from the pot
    steam.visible = si === 3 && t > wCook - 0.3 || si === 4 || si === 7;
    steam.userData.update(t, (i, tt) => { const f = ((tt * 0.5 + i / 14) % 1); return [-5.45 + Math.sin(i * 2 + tt) * 0.15, 1.1 + f * 1.8, Math.cos(i * 3 + tt) * 0.15, 0.1 + f * 0.25]; });
    motes.visible = (si === 5 && t > wRadiator - 0.3) || si === 6 || si === 11;
    motes.userData.update(t, (i, tt) => { const f = ((tt * 0.3 + i / 40) % 1); return [FX0 + 0.2 + ((i * 0.37) % 1) * (FX1 - FX0 - 0.4) + Math.sin(tt + i) * 0.1, 1.05 + f * 1.6, FZ0 + 0.2 + ((i * 0.61) % 1) * (FZ1 - FZ0 - 0.4), 1 - f * 0.7]; });
    refLine.visible = si === 8 && t > wSlope + 0.2;
    // soot cloud off Gus
    soot.visible = si === 16 && t > wSoot;
    // air wisps through paper doors (S17)
    airWisp.visible = si === 17 && t > wBreathe - 1.2;
    airWisp.userData.update(t, (i, tt) => { const f = ((tt * 0.45 + i / 30) % 1); return [-4.6 + (i % 10) * 0.48, 1.3 + ((i * 7) % 10) * 0.16 + Math.sin(tt * 2 + i) * 0.05, 3.6 - f * 2.4, 0.8]; });

    // city (S18)
    city.visible = si === 18;
    if (si === 18) {
      const xk = prog(t, wApart - 0.3, 0.8);
      const tr = xk > 0; if (shellMat.transparent !== tr) { shellMat.transparent = tr; shellMat.needsUpdate = true; } shellMat.opacity = 1 - 0.8 * xk; shellMat.depthWrite = xk < 0.5;
      heroWin.forEach(m => (m.visible = xk < 0.4));
      heatM.visible = pipeM.visible = xk > 0.05;
      heatList.forEach((h, f) => { const k = clamp((t - wApart - f * 0.12) / 0.3); heatM.setColorAt(f, glowCol.setRGB(lerp(0.33, 1, k), lerp(0.2, 0.5, k), lerp(0.13, 0.12, k))); }); heatM.instanceColor.needsUpdate = true;
      cityCars.forEach(c => { const x = CX - 120 + (((c.x0 + (c.lane ? 1 : -1) * t * 9) % 240) + 240) % 240; c.c.position.set(x, 0, c.lane ? 19.5 : 24.5); c.c.rotation.y = c.lane ? 0 : Math.PI; });
      cityFolk.forEach(f => { const x = CX - 60 + (((f.x0 + f.dir * t * 1.3) % 120) + 120) % 120; f.v.position.set(x, 0, 14.6 + (f.dir > 0 ? 0 : 0.8)); f.v.rotation.y = f.dir > 0 ? 0 : Math.PI; f.v.userData.walk(t); });
    }

    // overlays that follow world things
    kit.popScale(bCough, si === 2 && t > wSmoke2 + 0.3 ? popK(t, wSmoke2 + 0.3, 0.3) : 0);
    bCough.position.set(-1.3, 2.3, 1.2);
    kit.popScale(bHot, si === 12 && t > wSummer + 0.6 ? popK(t, wSummer + 0.6, 0.3) : 0);
    bHot.position.set(-3.2, 2.2, 7.0);
  });

  // ---------------- Gus ----------------
  const GUS_FINAL = new THREE.Vector3(3.3, 1.0, 2.15);
  on(t => {
    const si = curSi;
    gus.visible = false; setSoot(0);
    if (si === 16) {
      gus.visible = true;
      const land = prog(t, T0(16), 1.3, ease.out);
      const top = new THREE.Vector3(CHX + 0.05, CHTOP + 0.24, CHZ);
      gus.position.set(top.x + lerp(4.5, 0, land), top.y + lerp(2.2, 0, land), top.z + lerp(1.5, 0, land));
      gus.rotation.set(0, Math.PI * 0.9, 0);
      gus.userData.flap(t, land < 0.98);
      // warming toes: little shuffle; then soot blast
      if (land >= 0.98 && t < wSoot) { gus.rotation.y = Math.PI * 0.9 + Math.sin(t * 6) * 0.15; gus.position.y = top.y + Math.abs(Math.sin(t * 7)) * 0.03; }
      const sk = prog(t, wSoot, 0.35);
      setSoot(sk);
      if (t > wSoot) {
        const blast = prog(t, wSoot, 0.5, ease.out);
        gus.position.y = top.y + Math.sin(blast * Math.PI) * 0.35;
        gus.userData.flap(t, t < wSoot + 0.6);
        if (t > wSoot + 1.4) { gus.rotation.z = Math.sin((t - wSoot) * 30) * 0.18 * (1 - prog(t, wSoot + 1.4, 1.2)); gus.rotation.x = Math.sin((t - wSoot) * 24) * 0.12 * (1 - prog(t, wSoot + 1.4, 1.2)); }
      }
      soot.userData.update(t, (i, tt) => { const age = tt - wSoot - (i < 14 ? 0 : 1.4); if (age < 0) return null; const f = Math.min(1, age / 1.1); const a = i * 2.4; return [top.x + Math.cos(a) * f * 0.8, top.y + 0.3 + f * (i < 14 ? 0.9 : 0.4) + Math.sin(i) * 0.1, top.z + Math.sin(a) * f * 0.8, (i < 14 ? 0.18 : 0.08) * (1 - f * 0.5)]; });
    } else if (si === 20) {
      gus.visible = true; setSoot(0.25);
      const k = prog(t, T0(20) - 0.05, 0.6, ease.out);
      gus.position.set(GUS_FINAL.x + lerp(1.0, 0, k), GUS_FINAL.y + lerp(1.2, 0, k), GUS_FINAL.z);
      gus.rotation.set(0, -0.35 + Math.sin(t * 2.2) * 0.06, 0);
      gus.userData.flap(t, k < 0.97);
      if (k >= 0.97) gus.position.y = GUS_FINAL.y + Math.abs(Math.sin(t * 3.2)) * 0.015;
    }
    kit.popScale(bGus, t >= BG.a && t < BG.b ? popK(t, BG.a, 0.3) : 0);
    bGus.position.set(CHX + 0.35, CHTOP + 0.85, CHZ + 0.1);
    kit.popScale(bNext, t >= BN.a ? popK(t, BN.a, 0.3) : 0);
    bNext.position.set(GUS_FINAL.x + 0.45, GUS_FINAL.y + 0.2, GUS_FINAL.z + 0.05);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    const snowOn = curSi === 0 || curSi === 9 || (curSi === 12 && summerK < 0.5);
    snow.visible = snowOn;
    if (snowOn) {
      const c = new THREE.Vector3(); cam.getWorldDirection(c); c.multiplyScalar(curSi === 0 ? 4 : 7).add(cam.position);
      snow.userData.update(t, c, curSi === 0 ? 10 : 18, curSi === 0 ? 1.0 : 1.3, curSi === 0 ? [-9, -2.2, 1.5] : [-1.2, -1.4, 0.3], 0.5);
    }
  });
  const seg = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  // S0 hook: fast low run down the snowy lane, stone walls whipping past
  dir.follow(0, (t, u) => { const x = -34 + t * 11; return { pos: [x, 1.35 + Math.sin(t * 3.1) * 0.12, LZ + 1.75], look: [x + 6, 1.1, LZ - 1.4] }; });
  // S1-S2 the naive room: fire in the middle, then smoke + one warm spot
  dir.follow(T0(1), (t, u) => {
    const k = clamp((t - T0(1)) / (T1(2) - T0(1)));
    const a = lerp(0.75, -0.75, k), R = lerp(5.6, 3.4, k), y = lerp(3.6, 2.0, k);
    return { pos: [-2.4 + Math.sin(a) * R, y, Math.cos(a) * R], look: [-2.4, lerp(1.3, 1.6, k), 0] };
  });
  // S3 fire moves to the kitchen
  dir.follow(T0(3), (t, u) => ({ pos: seg([-1.5, 4.6, 7.5], [-8.6, 3.4, 6.0], ease.inOut(u)), look: seg([-3.6, 0.9, 0], [-5.4, 0.7, 0], ease.inOut(u)) }));
  // S4-S5 x-ray: channels light up, then over the back to the chimney
  dir.follow(T0(4), (t, u) => {
    const k = clamp((t - T0(4)) / (T1(5) - T0(4)));
    const a = lerp(-0.45, 0.75, ease.inOut(k)), R = lerp(5.4, 7.2, ease.inOut(k));
    const c = [lerp(-3.0, -1.8, k), 0.6, lerp(0, -1.9, ease.inOut(k))];
    return { pos: [c[0] + Math.sin(a) * R, lerp(4.4, 8.2, ease.inOut(k)), c[2] + Math.cos(a) * R + lerp(0, 1.5, k)], look: [c[0], lerp(0.7, 1.3, k), c[2]] };
  });
  // S6 family on the warm floor
  dir.follow(T0(6), (t, u) => { const a = lerp(0.75, -0.55, u); return { pos: [-2.4 + Math.sin(a) * 3.3, 2.05 - 0.2 * u, Math.cos(a) * 3.3], look: [-2.4, 1.35, 0] }; });
  // S7 backdraft in the kitchen
  dir.follow(T0(7), (t, u) => { const a = lerp(-0.25, -1.25, u), R = lerp(3.0, 2.1, u); return { pos: [-6.1 - Math.cos(a) * R, lerp(1.5, 1.0, u), -Math.sin(a) * R], look: [-6.4, lerp(0.7, 0.85, u), lerp(0.2, -0.3, u)] }; });
  // S8 section through the floor: smoke drifts uphill
  dir.follow(T0(8), (t, u) => ({ pos: seg([-3.9, 1.25, 3.3], [-1.6, 1.2, 2.9], u), look: seg([-3.2, 0.5, 0], [-1.9, 0.56, 0], u) }));
  // S9 winter night outside, the fire dies
  dir.follow(T0(9), (t, u) => ({ pos: seg([9, 3.0, 13], [3.5, 2.2, 9.0], u), look: seg([-3.5, 2.2, 0], [-3.0, 2.0, 0], u) }));
  // S10-S11 slabs + clay from above, then down to the sleepers
  dir.follow(T0(10), (t, u) => {
    const k = clamp((t - T0(10)) / (T1(11) - T0(10))), e = ease.inOut(clamp((k - 0.45) / 0.55));
    const p = seg([-2.4 + Math.sin(k * 2) * 0.8, 4.6, 3.6], [-4.8, 1.75, 2.4], e), l = seg([-2.4, 0.85, -0.2], [-2.2, 1.1, -0.6], e);
    return { pos: p, look: l };
  });
  // S12 seasons flip, yard
  dir.follow(T0(12), (t, u) => ({ pos: seg([-15, 2.6, 13], [-3.5, 1.7, 9.5], u), look: seg([-6, 1.8, 3], [-1.5, 1.6, 5], u) }));
  // S13-S14 maru rises, breezes, roof stretches into deep eaves
  dir.follow(T0(13), (t, u) => {
    const k = clamp((t - T0(13)) / (T1(14) - T0(13)));
    const a = lerp(0.95, 0.45, k), R = lerp(7.5, 15, ease.inOut(k));
    const c = [lerp(2.4, -1.0, ease.inOut(k)), 0, 0];
    return { pos: [c[0] + Math.sin(a) * R, lerp(1.0, 4.6, ease.inOut(k)), Math.cos(a) * R], look: [c[0], lerp(0.9, 3.4, ease.inOut(k)), lerp(0.6, 0, k)] };
  });
  // S15 sun angles, side view through the open maru
  dir.follow(T0(15), (t, u) => ({ pos: seg([11.5, 4.2, 4.6], [10.0, 3.6, 3.2], u), look: seg([RX, 3.4, 2.8], [RX, 3.0, 2.2], u) }));
  // S16 Gus on the chimney
  dir.follow(T0(16), (t, u) => { const tp = [CHX, CHTOP + 0.4, CHZ]; const a = lerp(0.6, 1.25, u), R = lerp(2.6, 1.9, u); return { pos: [tp[0] + Math.sin(a) * R, tp[1] + 0.25, tp[2] - Math.cos(a) * R], look: [tp[0], tp[1], tp[2]] }; });
  // S17 paper doors
  dir.follow(T0(17), (t, u) => ({ pos: seg([-5.8, 2.0, 5.8], [-0.6, 1.9, 5.2], ease.inOut(u)), look: seg([-3.6, 2.0, 2.4], [-1.6, 1.9, 2.4], ease.inOut(u)) }));
  // S18 modern apartments: rise up the x-rayed block
  dir.follow(T0(18), (t, u) => ({ pos: [CX - 30 + u * 34, lerp(4, 18, ease.inOut(u)), lerp(46, 58, u)], look: [CX - 8 + u * 10, lerp(14, 20, ease.inOut(u)), 0] }));
  // S19 golden hero
  dir.follow(T0(19), (t, u) => { const a = lerp(-0.8, 0.25, u), R = lerp(19, 8.5, u); return { pos: [-2.4 + Math.sin(a) * R, lerp(7.5, 3.4, u), 1 + Math.cos(a) * R], look: [-2.0, lerp(3.0, 2.6, u), 0] }; });
  // S20 Gus on the maru edge, camera gliding in alongside
  const gc = GUS_FINAL.clone().add(new THREE.Vector3(0, 0.6 * GS, 0));
  dir.follow(T0(20), (t, u) => {
    const d = lerp(3.15, 2.85, u), a = lerp(0.35, -0.12, u);
    const pos = [gc.x + Math.sin(a) * d, gc.y + 0.55, gc.z + Math.cos(a) * d];
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.05, -0.48) };
  });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [wFreezing, wMove, wRadiator, wOndol, wLazy, wFix, wSlabs, wUseless, wMaru, wEaves, w29, wSoot, w2000, T0(19) + 0.5].filter(x => x != null);
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => e.a < 1e8 && sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: wSoot, type: 'thud' }, { t: BG.a, type: 'pop' }, { t: BN.a, type: 'pop' }, { t: wRadiator, type: 'ding' }, { t: wFix + 0.2, type: 'ding' }, { t: T0(19) + 0.5, type: 'ding' });
  for (const m of slabs.slice(0, 6)) sfx.push({ t: T0(10) + 0.2 + m.userData.d * 0.16 + 0.4, type: 'thud' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
