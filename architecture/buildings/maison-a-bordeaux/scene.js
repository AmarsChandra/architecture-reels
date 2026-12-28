// Maison à Bordeaux — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): hilltop garden at y = 3 (z < 25); the slope (vineyards) falls south to the city plain at y = -40
// (z > 140); river z 195..330; old town on both banks. The house is centred on the origin, long side along x:
// lower "cave" level y 0..3 cut into the hill (open north onto a sunken courtyard at y = 0, x -17..17, z -24..4.5),
// glass level y 3..6.2 (level with the garden on the south), closed box y 6.2..9.6 (x -12..12, z -4.5..4.5).
// Stair cylinder at x = -6 (off centre); roof beam rests on it; cable ties the beam's west end (x = -14.2) down to a
// block in the courtyard; an inverted-L steel frame at x = 9 holds the east side. Lift platform 3.5 x 3 m at x 1.5..5,
// z -1.5..1.5, bookshelf wall beside it at z = 1.65.
import { sm, stdMat, instanced, reinstance, makeDirector, hudP, liveLabel, streakTex, canvasTex, hipRoofGeo,
  grassTex, soilTex, rockTex, boxTex, winTex, eagleTex, pigeonSilTex, glowTex, wheelchairPerson, cat } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences, DUR = timing.duration, N = S.length;
  const T0 = i => S[i].t0;
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < N ? T0(b + 1) : 1e9);
  const uS = (t, a, b = a) => clamp((t - T0(a)) / ((b + 1 < N ? T0(b + 1) : DUR) - T0(a)));
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after, fb) => { const w = W.find(w => w.s >= after - 0.05 && w.s < after + 7 && re.test(w.w)); return w ? w.s : fb; };
  const R = rng(1998);
  const C = ease.cruise;

  // ---------------- key word times ----------------
  const wWheel = at(/wheel/i, 0, 1.0), wFamily = at(/family/i, 0, 2.0), wReach = at(/reach/i, 0, 3.0);
  const wBung = at(/bungalow/i, T0(1), T0(1) + 1.8), wLevel = at(/level/i, T0(1), T0(1) + 3.2);
  const wSteep = at(/steep/i, T0(2), T0(2) + 1.6), wSprawl = at(/sprawl/i, T0(2), T0(2) + 2.6);
  const wTiny = at(/tiny/i, T0(3), T0(3) + 1.6), wHides = at(/hides/i, T0(3), T0(3) + 2.4);
  const wRoom = at(/room/i, T0(4), T0(4) + 2.6), wTwist = at(/twist/i, T0(4), T0(4) + 0.6);
  const w3 = at(/three|^3/i, T0(5), T0(5) + 0.8), wHalf = at(/half|3\.5/i, T0(5), T0(5) + 1.6), wOffice = at(/office/i, T0(5), T0(5) + 3.2);
  const wLevels = at(/levels/i, T0(6), T0(6) + 1.6), wChanges = at(/changes/i, T0(6), T0(6) + 2.6);
  const wShelf = at(/book/i, T0(7), T0(7) + 1.0), wHeight = at(/height/i, T0(7), T0(7) + 2.0), wReach2 = at(/reach/i, T0(7), T0(7) + 3.2);
  const wStack = at(/stack/i, T0(8), T0(8) + 2.2);
  const wCave = at(/cave/i, T0(9), T0(9) + 1.0);
  const wGlass = at(/glass/i, T0(10), T0(10) + 1.0), wInvis = at(/invisible/i, T0(10), T0(10) + 3.0);
  const wBox = at(/box/i, T0(11), T0(11) + 1.6), wPort = at(/porthole/i, T0(11), T0(11) + 2.8);
  const wHeavy = at(/heavy/i, T0(12), T0(12) + 0.8), wFloat = at(/float/i, T0(12), T0(12) + 1.8);
  const wBeam = at(/beam/i, T0(13), T0(13) + 2.4);
  const wTower = at(/tower/i, T0(14), T0(14) + 1.4), wFrame = at(/frame/i, T0(14), T0(14) + 3.0);
  const wSeesaw = at(/see/i, T0(15), T0(15) + 1.0), wCable = at(/cable/i, T0(15), T0(15) + 1.8), wBlock = at(/block/i, T0(15), T0(15) + 3.2);
  const wPuppet = at(/puppet|shadow/i, T0(16), T0(16) + 1.6), wEagle = at(/eagle/i, T0(16), T0(16) + 3.0), wCat = at(/cat/i, T0(16), T0(16) + 3.6);
  const w1998 = at(/nineteen|1998/i, T0(17), T0(17) + 1.4), wMoving = at(/moving/i, T0(17), T0(17) + 3.6);
  const wName = at(/maison|bordeaux|may/i, T0(18), T0(18) + 2.0);

  // ---------------- dimensions ----------------
  const GY = 3, L1 = 3, L2 = 6.2, TOP = 9.6, BX = 12, BZ = 4.5;
  const CYL = { x: -6, z: -1.2, r: 1.3, h: 11 };
  const BEAM = { x0: -14.6, x1: 7, y: 10.0, h: 1.0 };
  const ANCH = V3(-14.2, 0, 0);
  const LF = { x: 9, z0: 6.2, y: 10.5 };
  const PL = { x0: 1.5, x1: 5, z0: -1.5, z1: 1.5 }, PLX = (PL.x0 + PL.x1) / 2;
  const SHZ = 1.68;
  const CITY = -40, RIV0 = 195, RIV1 = 330;
  const ySlope = z => z < 25 ? GY : z > 140 ? CITY : lerp(GY, CITY, (z - 25) / 115);
  const GUSC = V3(-8.6, 0, 2.3);       // gag spot in the cave
  const GP = V3(4, GY, 13.5);          // Gus at the end: garden lawn south of the glass level

  // ---------------- materials ----------------
  const ubox = new THREE.BoxGeometry(1, 1, 1); ubox.translate(0, 0.5, 0);
  const cbox = new THREE.BoxGeometry(1, 1, 1);
  const gT = grassTex(); gT.repeat.set(60, 40); const grassMat = stdMat(0xffffff, { map: gT });
  const sT = soilTex(); sT.repeat.set(80, 40); const soilMat = stdMat(0xffffff, { map: sT });
  const rT = rockTex(); rT.repeat.set(12, 1.2); const rockMat = stdMat(0xffffff, { map: rT });
  const rT2 = rockTex(); rT2.repeat.set(5, 1); const caveMat = stdMat(0xffffff, { map: rT2, transparent: true, opacity: 1 });
  const bT = boxTex(); bT.repeat.set(5, 1); const boxMat = stdMat(0xffffff, { map: bT, roughness: 0.85, transparent: true, opacity: 1 });
  const paveT = canvasTex((g, r, S) => { g.fillStyle = '#8f887c'; g.fillRect(0, 0, S, S); for (let y = 0; y < S; y += 32) for (let x = 0; x < S; x += 32) { const v = Math.floor(165 + r() * 75); g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; g.fillRect(x + 2.5, y + 2.5, 27, 27); } }, 4);
  paveT.repeat.set(10, 8); const paveMat = stdMat(0xffffff, { map: paveT });
  const slabMat = stdMat(0xe9e4da);
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbfe0f0, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.4, depthWrite: false, side: THREE.DoubleSide });
  const steelMat = stdMat(0xd5dbe1, { metalness: 0.75, roughness: 0.25 });
  const beamMat = stdMat(0x2f3a46, { metalness: 0.5, roughness: 0.45, emissive: 0x000000 });
  const frameMat = stdMat(0x2f3a46, { metalness: 0.5, roughness: 0.45, emissive: 0x000000 });
  const cylMat = stdMat(0xcfd6dd, { metalness: 0.8, roughness: 0.2, emissive: 0x000000 });
  const cableMat = new THREE.MeshBasicMaterial({ color: 0xffb02e });
  const hotMat = kit.mat(0xffd84a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.8 });

  // ---------------- terrain ----------------
  const blk = (m, [x0, x1], [y0, y1], [z0, z1], parent = scene) => { const o = new THREE.Mesh(ubox, m); o.scale.set(x1 - x0, y1 - y0, z1 - z0); o.position.set((x0 + x1) / 2, y0, (z0 + z1) / 2); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const hillTops = [];
  // plateau blocks around the sunken courtyard (rock sides, grass tops)
  for (const [xr, zr] of [[[-160, 160], [-200, -24]], [[-160, 160], [BZ, 25]], [[-160, -17], [-24, BZ]], [[17, 160], [-24, BZ]]]) {
    blk(rockMat, xr, [CITY, GY - 0.02], zr);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(xr[1] - xr[0], zr[1] - zr[0]), grassMat); top.rotation.x = -Math.PI / 2; top.position.set((xr[0] + xr[1]) / 2, GY, (zr[0] + zr[1]) / 2); top.receiveShadow = true; scene.add(top); hillTops.push(top);
  }
  const pitFloor = new THREE.Mesh(new THREE.PlaneGeometry(34, 28.5), paveMat); pitFloor.rotation.x = -Math.PI / 2; pitFloor.position.set(0, 0, (-24 + BZ) / 2); pitFloor.receiveShadow = true; scene.add(pitFloor);
  // vineyard slope
  const slopeLen = Math.hypot(115, GY - CITY), slopeA = Math.atan2(GY - CITY, 115);
  const slope = new THREE.Mesh(new THREE.PlaneGeometry(320, slopeLen), soilMat); slope.rotation.x = -Math.PI / 2 + slopeA; slope.position.set(0, (GY + CITY) / 2, 82.5); slope.receiveShadow = true; scene.add(slope);
  const vines = [];
  for (let z = 28; z < 139; z += 2.4) for (let x = -158; x < 158; x += 2.2) { if (Math.abs(x) < 1.5) continue; vines.push({ p: [x + 1, ySlope(z) + 0.05, z], s: [1.8, 0.8 + R() * 0.3, 0.5], c: [0x4f8a3a, 0x5e9a44, 0x46803a, 0x6aa84c][Math.floor(R() * 4)] }); }
  instanced(scene, ubox, stdMat(0xffffff, { flat: true }), vines, { cast: true });
  // garden trees + hedge around the hilltop
  const treeSpots = [];
  for (let n = 0; n < 70; n++) { const a = R() * Math.PI * 2, rr = 34 + R() * 90, x = Math.cos(a) * rr, z = Math.sin(a) * rr * 0.6 - 30; if (z > 22 || (Math.abs(x) < 22 && z > -30)) continue; treeSpots.push([x, z]); }
  for (const x of [-40, -30, 28, 38, 46]) treeSpots.push([x, 18]);
  treeSpots.forEach(([x, z]) => kit.tree(scene, [x, GY, z], 2.2 + R() * 1.6));
  // city plain, river, old town, bridge
  const plain = new THREE.Mesh(new THREE.PlaneGeometry(2400, 1400), stdMat(0xd9cfba)); plain.rotation.x = -Math.PI / 2; plain.position.set(0, CITY - 0.02, 700); plain.receiveShadow = true; scene.add(plain);
  const seaTex = streakTex(31, { base: '#5d8fa0', streak: 'rgba(225,240,245,0.6)', dark: 'rgba(40,70,85,0.45)', n: 90, len: 26 }); seaTex.repeat.set(60, 20);
  const river = new THREE.Mesh(new THREE.PlaneGeometry(2400, RIV1 - RIV0), stdMat(0xffffff, { map: seaTex, roughness: 0.3 })); river.rotation.x = -Math.PI / 2; river.position.set(0, CITY + 0.05, (RIV0 + RIV1) / 2); scene.add(river);
  kit.box(scene, [2400, 0.12, 9], 0x55575c, [0, CITY, 146]); kit.box(scene, [2400, 0.12, 8], 0x55575c, [0, CITY, RIV0 - 6]);
  const hipGeo = hipRoofGeo();
  const wallCols = [0xf1e6cc, 0xeadbb8, 0xf5eedd, 0xe3d2ae, 0xefe2c2], roofCols = [0x9aa2ab, 0x8a939c, 0xb86a44, 0xa95e3c];
  const hw = [], hr = [];
  const addHouse = (x, z) => { const w = 7 + R() * 4, d = 8 + R() * 4, h = 8 + Math.floor(R() * 4) * 3; hw.push({ p: [x, CITY, z], s: [w, h, d], c: wallCols[Math.floor(R() * 5)] }); hr.push({ p: [x, CITY + h, z], s: [w * 1.08, 2 + R(), d * 1.08], c: roofCols[Math.floor(R() * 4)] }); };
  for (let x = -600; x < 600; x += 11) for (let z = 154; z < RIV0 - 12; z += 12) { if (Math.abs(x) < 10 || R() < 0.12) continue; addHouse(x + (R() - 0.5) * 2, z); }
  for (let x = -700; x < 700; x += 12) for (let z = RIV1 + 12; z < 900; z += 13) { if (R() < 0.15 || Math.abs(((x + 1200) % 96) - 48) > 42) continue; addHouse(x + (R() - 0.5) * 3, z + (R() - 0.5) * 3); }
  const wT = winTex(); instanced(scene, ubox, stdMat(0xffffff, { map: wT }), hw); instanced(scene, hipGeo, stdMat(0xffffff, { flat: true }), hr);
  for (const [x, z, h] of [[-160, 420, 60], [120, 470, 48], [300, 400, 38]]) { const sp = new THREE.Mesh(new THREE.ConeGeometry(4, h, 8), stdMat(0xd8ccb0)); sp.position.set(x, CITY + h / 2 + 18, z); scene.add(sp); blk(stdMat(0xe6dcc4), [x - 9, x + 9], [CITY, CITY + 20], [z - 14, z + 14]); }
  // stone arch bridge
  const BRX = -70;
  blk(stdMat(0xc9a27a), [BRX - 7, BRX + 7], [CITY + 7, CITY + 8.6], [RIV0 - 10, RIV1 + 10]);
  const piers = []; for (let z = RIV0 + 8; z < RIV1; z += 16) piers.push({ p: [BRX, CITY - 1, z], s: [13, 8, 4] });
  instanced(scene, ubox, stdMat(0xcf9a6e), piers);
  const bridgeCars = [], cars = [];
  for (let n = 0; n < 12; n++) { const d = n % 2 ? 1 : -1; bridgeCars.push({ c: kit.car(scene, [BRX + d * 2.4, CITY + 8.6, 0], style.PALETTE.cars[n % 7], d > 0 ? -Math.PI / 2 : Math.PI / 2), z0: R() * 160, v: d * (10 + R() * 4) }); }
  for (let n = 0; n < 40; n++) { const d = n % 2 ? 1 : -1, z = n < 20 ? 146 : RIV0 - 6; cars.push({ c: kit.car(scene, [0, CITY, z + d * 2], style.PALETTE.cars[n % 7], d > 0 ? 0 : Math.PI), x0: R() * 600, v: d * (11 + R() * 5) }); }
  const boats = [];
  for (let n = 0; n < 10; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [16, 1.6, 4.5], [0xffffff, 0x2f5d7c, 0xe8e2d4][n % 3], [0, -0.6, 0]); kit.box(g, [6, 2, 3.4], 0xf4f1ea, [-2, 1, 0]); boats.push({ g, x0: -500 + R() * 1000, z: RIV0 + 20 + R() * 100, v: (R() < 0.5 ? -1 : 1) * (4 + R() * 3) }); }
  const riversideWalkers = []; for (let n = 0; n < 50; n++) riversideWalkers.push({ p: kit.person(scene, [0, CITY, 0], 1), x0: R() * 300, z: R() < 0.5 ? 151 : RIV0 - 1.5, v: (R() < 0.5 ? -1 : 1) * (1.1 + R() * 0.5), ph: R() * 6 });

  // ---------------- S0: family on the empty hilltop ----------------
  const familyG = new THREE.Group(); scene.add(familyG);
  const owner = wheelchairPerson(kit, familyG, [0, GY, 9]);
  const famP = [[1.6, 8.2], [2.4, 10.4], [-1.4, 10.6], [-2.2, 8.6]].map(([x, z], n) => kit.person(familyG, [x, GY, z], n > 1 ? 0.7 : 1));
  const stakes = []; for (const [x, z] of [[-12, -4.5], [12, -4.5], [12, 4.5], [-12, 4.5]]) stakes.push(kit.box(scene, [0.15, 1.3, 0.15], 0xff6b3d, [x, 0, z]));

  // ---------------- S1-S2: naive bungalow ----------------
  const bungG = new THREE.Group(); scene.add(bungG);
  const bw = winTex(); bw.repeat.set(16, 1);
  const bungMain = blk(stdMat(0xffffff, { map: bw }), [-30, 30], [GY, GY + 3.2], [8, 16], bungG);
  const bungRoof = blk(stdMat(0xd6d0c4), [-30.4, 30.4], [GY + 3.2, GY + 3.6], [7.6, 16.4], bungG);
  const bungExt = [];
  for (let k = 0; k < 7; k++) { const z0 = 16 + k * 9, y = ySlope(z0 + 9) + 2.4 + k * 0.1; const g = new THREE.Group(); bungG.add(g);
    const bwx = winTex(); bwx.repeat.set(1, 1);
    blk(stdMat(0xffffff, { map: bwx }), [6, 14], [y, y + 3.2], [z0, z0 + 9], g); blk(stdMat(0xd6d0c4), [5.6, 14.4], [y + 3.2, y + 3.6], [z0 - 0.1, z0 + 9.1], g);
    for (const [x, z] of [[6.4, z0 + 0.4], [13.6, z0 + 0.4], [6.4, z0 + 8.6], [13.6, z0 + 8.6]]) { const st = kit.rod(g, [x, ySlope(z) - 1, z], [x, y, z], 0.18, 0x777b80); }
    g.userData = { y, z0 }; bungExt.push(g); }

  // ---------------- S3-S4: lift shaft demo ----------------
  const shaftG = new THREE.Group(); shaftG.position.set(PLX, 0, 0); scene.add(shaftG);
  const shaftMat = stdMat(0x3a3f47, { transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
  const shaftWalls = [[0, -1.9, 0], [0, 1.9, Math.PI], [1.9, 0, -Math.PI / 2], [-1.9, 0, Math.PI / 2]].map(([x, z, ry]) => { const piv = new THREE.Group(); piv.position.set(x, 0, z); piv.rotation.y = ry; shaftG.add(piv); const m = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 10), shaftMat); m.position.y = 5; piv.add(m); return piv; });
  const shaftFrame = []; for (const [x, z] of [[-1.9, -1.9], [1.9, -1.9], [1.9, 1.9], [-1.9, 1.9]]) shaftFrame.push(kit.rod(shaftG, [x, 0, z], [x, 10, z], 0.08, 0x2b2f35));
  const cabin = new THREE.Group(); shaftG.add(cabin);
  const cabMat = stdMat(0x6d7580, { metalness: 0.4, transparent: true, opacity: 0.75 });
  for (const [x, z, w, d] of [[0, -0.75, 1.5, 0.06], [0, 0.75, 1.5, 0.06], [0.75, 0, 0.06, 1.5], [-0.75, 0, 0.06, 1.5]]) blk(cabMat, [x - w / 2, x + w / 2], [0, 2.2], [z - d / 2, z + d / 2], cabin);
  blk(stdMat(0x50565e), [-0.78, 0.78], [2.2, 2.3], [-0.78, 0.78], cabin);
  const cabPerson = wheelchairPerson(kit, cabin, [0, 0.02, 0]); cabPerson.scale.setScalar(0.95); cabPerson.rotation.y = -Math.PI / 2;

  // ---------------- house: slabs, furniture, platform, shelf ----------------
  const house = new THREE.Group(); scene.add(house);
  const coreG = new THREE.Group(); house.add(coreG);          // slabs + furniture + shelf (cutaway)
  const slabWithHole = (y, th, parent) => { for (const [xr, zr] of [[[-BX, PL.x0], [-BZ, BZ]], [[PL.x1, BX], [-BZ, BZ]], [[PL.x0, PL.x1], [-BZ, PL.z0]], [[PL.x0, PL.x1], [SHZ + 0.2, BZ]]]) blk(slabMat, xr, [y - th, y], zr, parent); };
  slabWithHole(L1, 0.3, coreG);
  const upperG = new THREE.Group(); house.add(upperG);        // box + beam + hangers (pivot handled by position/rotation)
  const upperPivot = V3(CYL.x, BEAM.y + 0.5, 0);
  upperG.position.copy(upperPivot);
  const upIn = new THREE.Group(); upIn.position.copy(upperPivot).multiplyScalar(-1); upperG.add(upIn);
  const boxFloor = new THREE.Group(); upIn.add(boxFloor); slabWithHole(L2 + 0.3, 0.3, boxFloor);
  // furniture
  const furn = new THREE.Group(); coreG.add(furn);
  kit.box(furn, [4, 0.95, 0.8], 0xf2efe8, [8.5, 0, 3.5]); kit.box(furn, [4, 0.06, 0.82], 0x3c3f44, [8.5, 0.95, 3.5]);
  kit.box(furn, [2.2, 0.75, 1.1], 0x9b7a55, [-2.5, 0, 1.5]);
  for (const x of [-3.2, -1.8]) for (const z of [0.6, 2.4]) kit.box(furn, [0.45, 0.45, 0.45], 0x6b5a48, [x, 0, z]);
  kit.box(furn, [3.2, 0.5, 1.1], 0xc8553d, [-2, L1, -2.4]); kit.box(furn, [3.2, 0.5, 0.3], 0xc8553d, [-2, L1 + 0.5, -2.85]);
  kit.box(furn, [2.6, 0.03, 2], 0xe6d6b5, [-2, L1 + 0.01, -0.8]);
  kit.box(furn, [1.2, 0.45, 1.2], 0x404448, [8, L1, -1.6]);
  const bedG = new THREE.Group(); upIn.add(bedG);
  for (const x of [-9.5, 7.8]) { kit.box(bedG, [2.1, 0.5, 1.7], 0xf4f1ea, [x, L2 + 0.3, 2.6]); kit.box(bedG, [0.5, 0.15, 1.5], 0xffffff, [x - 0.75, L2 + 0.8, 2.6]); }
  // wine racks in the cave
  const wine = []; for (let x = 7.8; x < 11.4; x += 0.3) for (let y = 0.3; y < 2.6; y += 0.3) wine.push({ p: [x, y, -3.9], s: [0.22, 0.22, 0.6], c: R() < 0.5 ? 0x5a1f2a : 0x2f3a24 });
  instanced(furn, cbox, stdMat(0xffffff), wine, { cast: false });
  // stair cylinder
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(CYL.r, CYL.r, CYL.h, 28), cylMat); cyl.position.set(CYL.x, CYL.h / 2, CYL.z); cyl.castShadow = cyl.receiveShadow = true; house.add(cyl);
  const cylRings = []; for (let y = 0.6; y < CYL.h; y += 0.9) cylRings.push({ p: [CYL.x, y, CYL.z], s: [1, 1, 1] });
  instanced(house, new THREE.TorusGeometry(CYL.r + 0.01, 0.03, 4, 28).rotateX(Math.PI / 2), stdMat(0x9aa4ae, { metalness: 0.6 }), cylRings, { cast: false });
  // bookshelf wall (full height)
  const shelfG = new THREE.Group(); house.add(shelfG);
  const SHX0 = 0.4, SHX1 = 6.1;
  blk(stdMat(0x2b2b2e), [SHX0, SHX1], [0, TOP], [SHZ, SHZ + 0.35], shelfG);
  const shelfBoards = []; for (let y = 0; y <= TOP; y += 0.42) shelfBoards.push({ p: [(SHX0 + SHX1) / 2, y, SHZ - 0.12], s: [SHX1 - SHX0, 0.03, 0.3] });
  instanced(shelfG, ubox, stdMat(0xd8d4cc), shelfBoards, { cast: false });
  const bookCols = [0xc8553d, 0x2f5d7c, 0xe8c14e, 0x6cc3a0, 0xf2efe8, 0x8a4f7d, 0x3c6e47, 0xd98a3d, 0x1f2b3a];
  const books = [];
  for (let row = 0; row * 0.42 + 0.4 < TOP; row++) { let x = SHX0 + 0.05; while (x < SHX1 - 0.12) { const w = 0.06 + R() * 0.07, h = 0.26 + R() * 0.1; books.push({ p: [x + w / 2, row * 0.42 + 0.03, SHZ - 0.14], s: [w, h, 0.24], c: bookCols[Math.floor(R() * bookCols.length)], row, x }); x += w + 0.005; if (R() < 0.04) x += 0.25; } }
  const bookMesh = instanced(shelfG, ubox, stdMat(0xffffff), books, { cast: false });
  // the platform (3.5 x 3 m) with desk, lamp and the owner
  const plat = new THREE.Group(); plat.position.set(PLX, 0, 0); house.add(plat);
  blk(stdMat(0xb9bec4, { metalness: 0.4, roughness: 0.4 }), [-1.75, 1.75], [-0.22, 0.02], [-1.5, 1.5], plat);
  kit.box(plat, [3.5, 0.04, 0.04], 0xffd84a, [0, 0.03, -1.5]); kit.box(plat, [3.5, 0.04, 0.04], 0xffd84a, [0, 0.03, 1.5]);
  kit.box(plat, [1.5, 0.05, 0.75], 0x9b7a55, [0.6, 0.74, 0.55]); for (const [x, z] of [[-0.1, 0.25], [1.3, 0.25], [-0.1, 0.85], [1.3, 0.85]]) kit.box(plat, [0.05, 0.74, 0.05], 0x2a2d31, [x, 0, z]);
  kit.box(plat, [0.35, 0.25, 0.04], 0x22262b, [0.9, 0.79, 0.75]); kit.rod(plat, [0.2, 0.78, 0.7], [0.2, 1.25, 0.7], 0.02, 0x2a2d31);
  const lampHead = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.16, 10), kit.mat(0xffd84a)); lampHead.position.set(0.2, 1.3, 0.7); plat.add(lampHead);
  const platOwner = wheelchairPerson(kit, plat, [0.55, 0.02, -0.25]); platOwner.rotation.y = Math.PI / 2;
  // dimension rods for S5
  const rodX = kit.rod(scene, [PL.x0, 3.35, PL.z0 - 0.45], [PL.x1, 3.35, PL.z0 - 0.45], 0.09, 0, { material: hotMat });
  const rodZ = kit.rod(scene, [PL.x1 + 0.45, 3.35, PL.z0], [PL.x1 + 0.45, 3.35, PL.z1], 0.09, 0, { material: hotMat });
  // floor people (S17)
  const floorPeople = [[-7, 0, 0.5], [-1, L1, 1.5], [9, L1, 0.5], [-9, L2 + 0.3, -1.5], [6.5, L2 + 0.3, -1.6]].map(([x, y, z], n) => { const p = kit.person(n > 2 ? upIn : house, [x, y, z], n === 4 ? 0.7 : 1); return p; });

  // ---------------- the three volumes ----------------
  // 1. cave front (north, facing the courtyard): rock wall with irregular openings + cave side walls
  const caveG = new THREE.Group(); house.add(caveG);
  const openings = [[-11.4, -9.6], [-5.4, -2.2], [6.2, 8.4], [10.0, 11.4]];
  let cx = -BX; for (const [a, b] of openings) { blk(caveMat, [cx, a], [0, L1 - 0.3], [-BZ - 0.4, -BZ + 0.2], caveG); cx = b; } blk(caveMat, [cx, BX], [0, L1 - 0.3], [-BZ - 0.4, -BZ + 0.2], caveG);
  for (const [a, b] of openings) blk(caveMat, [a, b], [2.1 + R() * 0.3, L1 - 0.3], [-BZ - 0.4, -BZ + 0.2], caveG);
  for (const x of [-BX, BX]) blk(caveMat, [x - 0.3, x + 0.3], [0, L1 - 0.3], [-BZ - 0.4, BZ], caveG);
  const caveGlow = []; for (const [a, b] of openings) { const m = new THREE.Mesh(new THREE.PlaneGeometry(b - a - 0.2, 1.9), new THREE.MeshBasicMaterial({ color: 0xffc77a, transparent: true, opacity: 0, depthWrite: false })); m.position.set((a + b) / 2, 1.0, -BZ + 0.6); caveG.add(m); caveGlow.push(m); }
  // 2. glass level
  const glassG = new THREE.Group(); house.add(glassG);
  const panes = [];
  for (let k = 0; k < 12; k++) for (const sgn of [-1, 1]) { const x = -BX + 1 + k * 2; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.98, L2 - L1), glassMat); m.position.set(x, (L1 + L2) / 2, sgn * (BZ - 0.15)); m.renderOrder = 3; glassG.add(m); panes.push({ m, x, sgn, k }); }
  for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * BZ - 0.3, L2 - L1), glassMat); m.rotation.y = Math.PI / 2; m.position.set(sx * (BX - 0.15), (L1 + L2) / 2, 0); m.renderOrder = 3; glassG.add(m); }
  const mull = []; for (let k = 0; k <= 12; k++) for (const sgn of [-1, 1]) mull.push({ p: [-BX + k * 2, L1, sgn * (BZ - 0.15)], s: [0.06, L2 - L1, 0.06] });
  instanced(glassG, ubox, stdMat(0x2b2f35), mull, { cast: false });
  const cracks = []; for (let k = 0; k < 14; k++) { const c = new THREE.Mesh(cbox, kit.mat(0xffffff, { unique: true })); c.scale.set(0.9 + R() * 1.2, 0.05, 0.05); c.position.set(-6 + R() * 16, L1 + 0.5 + R() * 2.5, -BZ - 0.02); c.rotation.z = (R() - 0.5) * 2.2; c.visible = false; glassG.add(c); cracks.push(c); }
  // 3. the closed box (part of upIn so it can hang / tilt with the beam)
  const boxG = new THREE.Group(); upIn.add(boxG);
  const boxWalls = [];
  for (const [xr, zr] of [[[-BX, BX], [-BZ, -BZ + 0.3]], [[-BX, BX], [BZ - 0.3, BZ]], [[-BX, -BX + 0.3], [-BZ, BZ]], [[BX - 0.3, BX], [-BZ, BZ]]]) boxWalls.push(blk(boxMat, xr, [L2, TOP], zr, boxG));
  boxWalls.push(blk(boxMat, [-BX, BX], [TOP - 0.3, TOP], [-BZ, BZ], boxG));
  // portholes
  const portItems = [];
  for (const sgn of [-1, 1]) for (let n = 0; n < 22; n++) { const x = -BX + 1 + R() * (2 * BX - 2), y = L2 + 0.8 + R() * 2.2, rr = 0.18 + R() * 0.22; if (portItems.some(o => o.sgn === sgn && Math.hypot(o.x - x, o.y - y) < o.rr + rr + 0.3)) continue; portItems.push({ sgn, x, y, rr, p: [x, y, sgn * (BZ + 0.01)], s: [rr, rr, 1], r: sgn < 0 ? Math.PI : 0, d: R() }); }
  for (const sx of [-1, 1]) for (let n = 0; n < 6; n++) { const z = -BZ + 0.8 + R() * (2 * BZ - 1.6), y = L2 + 0.8 + R() * 2.2, rr = 0.2 + R() * 0.15; portItems.push({ sgn: 0, x: sx * BX, y, rr, p: [sx * (BX + 0.01), y, z], s: [rr, rr, 1], r: sx * Math.PI / 2, d: R() }); }
  const portMesh = instanced(boxG, new THREE.CircleGeometry(1, 20), new THREE.MeshStandardMaterial({ color: 0x1f2a33, roughness: 0.1, metalness: 0.6, emissive: 0x334455, emissiveIntensity: 0.4 }), portItems, { cast: false });
  const rimMesh = instanced(boxG, new THREE.RingGeometry(1, 1.18, 20), stdMat(0xb9c2ca, { metalness: 0.7, side: THREE.DoubleSide }), portItems.map(o => ({ ...o, p: [o.p[0] * 1.0005, o.p[1], o.p[2] * 1.0005] })), { cast: false });
  // beam + hangers on the roof
  const beamG = new THREE.Group(); upIn.add(beamG);
  const beamLen = BEAM.x1 - BEAM.x0;
  const beam = blk(beamMat, [BEAM.x0, BEAM.x1], [BEAM.y, BEAM.y + BEAM.h], [-0.35, 0.35], beamG);
  for (const sx of [-1, 1]) blk(beamMat, [BEAM.x0, BEAM.x1], [BEAM.y + (sx > 0 ? BEAM.h - 0.08 : 0), BEAM.y + (sx > 0 ? BEAM.h : 0.08)], [-0.6, 0.6], beamG);
  const hangers = [-10, -2, 2, 6].map(x => kit.rod(upIn, [x, TOP, 0], [x, BEAM.y, 0], 0.09, 0x2f3a46));
  // L-frame (east end): leg in the garden, arm across the roof
  const lfG = new THREE.Group(); house.add(lfG);
  const lfLeg = blk(frameMat, [LF.x - 0.35, LF.x + 0.35], [GY, LF.y + 0.7], [LF.z0 - 0.35, LF.z0 + 0.35], lfG);
  const lfArm = blk(frameMat, [LF.x - 0.35, LF.x + 0.35], [LF.y, LF.y + 0.7], [-BZ, LF.z0 + 0.35], lfG);
  const lfHang = [-2.5, 1.5].map(z => kit.rod(lfG, [LF.x, TOP, z], [LF.x, LF.y, z], 0.08, 0x2f3a46));
  // cable + anchor block
  const anchor = blk(stdMat(0x8c8c88), [ANCH.x - 1.2, ANCH.x + 1.2], [-0.4, 0.8], [ANCH.z - 1.2, ANCH.z + 1.2]);
  const cable = kit.rod(scene, [ANCH.x, 0.8, ANCH.z], [ANCH.x, BEAM.y, ANCH.z], 0.11, 0, { material: cableMat });
  const tipArrow = new THREE.Group(); scene.add(tipArrow);
  { const c = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.9, 10), hotMat); c.position.y = 0.45; tipArrow.add(c); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.4, 8), hotMat); r.position.y = -0.6; tipArrow.add(r); }
  const loadArrows = [-9, -3, 3, 8].map(x => { const g = new THREE.Group(); scene.add(g); const c = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.8, 10), kit.mat(0xff5a3c, { unique: true })); c.rotation.z = Math.PI; g.add(c); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.2, 8), kit.mat(0xff5a3c)); r.position.y = 0.95; g.add(r); g.userData.x = x; return g; });

  // ---------------- Gus gag props (cave) ----------------
  const gagG = new THREE.Group(); scene.add(gagG);
  const lamp = new THREE.Group(); lamp.position.set(GUSC.x + 0.9, 0, GUSC.z - 2.4); gagG.add(lamp);
  kit.box(lamp, [0.35, 0.06, 0.35], 0x2a2d31, [0, 0, 0]); kit.rod(lamp, [0, 0, 0], [0, 0.7, 0], 0.03, 0x2a2d31);
  const lampCone = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 0.3, 12, 1, true), kit.mat(0xffd84a, { side: THREE.DoubleSide })); lampCone.rotation.x = Math.PI / 2 - 0.25; lampCone.rotation.y = -0.3; lampCone.position.y = 0.8; lamp.add(lampCone);
  const beamCone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 4.6, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  beamCone.geometry.translate(0, -2.3, 0); beamCone.position.set(0, 0.8, 0); beamCone.rotation.x = -Math.PI / 2 + 0.22; beamCone.rotation.z = 0.12; lamp.add(beamCone);
  const WALLZ = BZ - 0.04;
  { const t2 = rockTex(); t2.repeat.set(7, 1); const wall = new THREE.Mesh(new THREE.PlaneGeometry(23.4, 2.7), stdMat(0xffffff, { map: t2 })); wall.rotation.y = Math.PI; wall.position.set(0, 1.35, BZ - 0.01); wall.receiveShadow = true; house.add(wall); }
  const glowSpot = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 3.4), new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, opacity: 0, depthWrite: false })); glowSpot.rotation.y = Math.PI; glowSpot.position.set(GUSC.x + 0.1, 1.45, WALLZ - 0.02); gagG.add(glowSpot);
  const eagleMat = new THREE.MeshBasicMaterial({ map: eagleTex(), color: 0x1a1410, transparent: true, opacity: 0, depthWrite: false });
  const pigMat = new THREE.MeshBasicMaterial({ map: pigeonSilTex(), color: 0x1a1410, transparent: true, opacity: 0, depthWrite: false });
  const eagleSh = new THREE.Mesh(new THREE.PlaneGeometry(2, 1), eagleMat); eagleSh.rotation.y = Math.PI; eagleSh.position.set(GUSC.x, 1.6, WALLZ - 0.05); eagleSh.renderOrder = 4; gagG.add(eagleSh);
  const pigSh = new THREE.Mesh(new THREE.PlaneGeometry(2, 1), pigMat); pigSh.rotation.y = Math.PI; pigSh.position.set(GUSC.x, 1.2, WALLZ - 0.04); pigSh.renderOrder = 4; gagG.add(pigSh);
  const kitty = cat(kit, gagG); kitty.scale.setScalar(1.1);
  const dust = instanced(gagG, new THREE.SphereGeometry(0.05, 5, 4), new THREE.MeshBasicMaterial({ color: 0xd9c9a8 }), Array.from({ length: 14 }, () => ({ p: [0, 0, 0], s: [1, 1, 1], a: R() * 6, v: 0.6 + R() })), { cast: false });

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.6); gus.visible = false;
  const gusWings = []; gus.traverse(o => { if (o.userData && o.userData.side) gusWings.push(o); });
  const gusTail = gus.children.find(o => o.isMesh && o.geometry.type === 'BoxGeometry' && Math.abs(o.geometry.parameters.width - 0.6) < 1e-3);

  // ---------------- HUD overlays ----------------
  const hud = [];
  const L = (text, sy, t0, t1, o = {}) => { const s = kit.label(scene, text, [0, 0, 0], 1, { color: o.color ?? '#ffffff' }); s.visible = false; const e = { s, sy, sx: o.sx ?? 0, t0, t1, frac: o.frac ?? 0.042 }; hud.push(e); return e; };
  const TOPY = 0.62, LOWY = 0.44;
  L('FAMILY HOUSE', TOPY, wFamily - 0.1, T0(1));
  L('REACH EVERYTHING', LOWY, wReach - 0.15, T0(1), { color: '#ffd25a', frac: 0.036 });
  L('ONE LEVEL', TOPY, wBung - 0.1, T0(2));
  L('STEEP HILL', TOPY, wSteep - 0.1, wSprawl - 0.2, { color: '#ffd25a' });
  L('TOO LONG!', TOPY, wSprawl - 0.1, T0(3), { color: '#ff6a4a', frac: 0.05 });
  L('TINY BOX', TOPY, wTiny - 0.1, T0(4), { color: '#ff6a4a' });
  L('HIDDEN', LOWY, wHides - 0.1, T0(4), { color: '#ffffff' });
  L('A ROOM THAT MOVES', TOPY, wRoom - 0.2, T0(5), { color: '#ffd25a', frac: 0.036 });
  L('3 m × 3.5 m', TOPY, w3 - 0.1, T0(6), { color: '#ffd25a' });
  L('MOVING OFFICE', LOWY, wOffice - 0.2, T0(6));
  const floorL = liveLabel(scene, { maxChars: 12 }); floorL.visible = false; hud.push({ s: floorL, sy: TOPY, sx: 0, t0: T0(6) + 0.2, t1: T0(7), frac: 0.042 });
  L('3 LEVELS', LOWY, wLevels - 0.1, T0(7), { color: '#ffd25a' });
  L('BOOKSHELF WALL', TOPY, wShelf - 0.1, T0(8), { frac: 0.038 });
  L('FULL HEIGHT', LOWY, wHeight - 0.1, T0(8), { color: '#ffd25a' });
  L('3 HOUSES', TOPY, wStack - 0.3, T0(9), { color: '#ffd25a', frac: 0.05 });
  L('CAVE', TOPY, wCave - 0.1, T0(10), { color: '#ffe0b0' });
  L('GLASS', TOPY, wGlass - 0.1, T0(11), { color: '#bfe9ff' });
  L('ALMOST INVISIBLE', LOWY, wInvis - 0.3, T0(11), { frac: 0.036 });
  L('CLOSED BOX', TOPY, wBox - 0.2, T0(12));
  L('PORTHOLES', LOWY, wPort - 0.1, T0(12), { color: '#ffd25a' });
  L('HEAVY!', TOPY, wHeavy - 0.1, T0(13), { color: '#ff6a4a', frac: 0.055 });
  L('STEEL BEAM', TOPY, wBeam - 0.1, T0(14));
  L('STAIR TOWER', TOPY, wTower - 0.2, T0(15), { color: '#dfe9f2' });
  L('STEEL FRAME', LOWY, wFrame - 0.2, T0(15), { color: '#ffd25a' });
  L('SEESAW?', TOPY, wSeesaw - 0.1, wCable - 0.05, { color: '#ff6a4a' });
  L('CABLE', TOPY, wCable, T0(16), { color: '#ffb02e' });
  L('ANCHOR BLOCK', LOWY, wBlock - 0.1, T0(16));
  L('SHADOW SHOW', TOPY, wPuppet - 0.1, wEagle - 0.05, { color: '#ffe0b0' });
  L('GIANT EAGLE!', TOPY, wEagle, T0(17), { color: '#ffd25a', frac: 0.05 });
  L('BUILT 1998', TOPY, w1998 - 0.1, T0(18), { color: '#ffd25a' });
  L('Maison à Bordeaux', TOPY + 0.06, T0(18) + 0.3, T0(19), { frac: 0.05 });
  L('France · 1998', LOWY, T0(18) + 0.8, T0(19), { frac: 0.032, color: '#ffe9c2' });
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1); nextB.visible = false;

  // ---------------- timeline helpers ----------------
  const cutaway = t => inS(t, 6, 7);
  const xray = t => inS(t, 14) || inS(t, 17);
  const dropK = (t, n) => t < T0(8) ? 0 : prog(t, wStack - 0.9 + n * 0.45, 0.6, ease.back);
  // platform height
  const platY = t => {
    if (inS(t, 4)) return lerp(0, L1, prog(t, wRoom - 0.9, 1.6, ease.inOut));
    if (inS(t, 5)) return L1;
    if (inS(t, 6)) { const a = T0(6) + 0.4; return t < a + 1.4 ? lerp(0, L1, prog(t, a, 1.4)) : lerp(L1, L2 + 0.3, prog(t, a + 2.0, 1.4)); }
    if (inS(t, 7)) return lerp(L2 + 0.3, 0, prog(t, T0(7) + 0.3, 3.4, ease.inOut));
    if (inS(t, 17)) { const u = uS(t, 17); return u < 0.5 ? lerp(0, L1, sm(u / 0.45)) : lerp(L1, L2 + 0.3, sm((u - 0.5) / 0.45)); }
    return L1;
  };
  const sagK = t => inS(t, 12) ? prog(t, wHeavy, 0.5, ease.in) : inS(t, 13) ? 1 - prog(t, wBeam + 0.4, 0.8, ease.back) : 0;
  const beamK = t => t < T0(13) ? 0 : inS(t, 13) ? prog(t, T0(13) + 0.2, 1.1, ease.out) : 1;
  const tiltK = t => inS(t, 15) ? prog(t, wSeesaw - 0.3, 0.6, ease.out) * (1 - prog(t, wCable + 0.5, 0.6, ease.inOut)) : 0;
  const cableK = t => t < T0(15) ? 0 : inS(t, 15) ? prog(t, wCable - 0.2, 0.7, ease.out) : 1;

  on(t => {
    const gold = t >= T0(18) - 0.05, gk = gold ? prog(t, T0(18) - 0.05, 1.4) : 0;
    setGolden(gk); sun.intensity = 2.7; hemi.intensity = 1.5 - 0.5 * gk;
    scene.fog.near = 320; scene.fog.far = 1500;
    const st = inS(t, 0) && t < T0(0) + 2.6 ? V3(0, CITY, 200) : V3(0, 0, 0);
    sun.target.position.copy(st); sun.position.set(st.x + 110 + 120 * gk, st.y + 200 - 130 * gk, st.z + 150);
    seaTex.offset.set(t * 0.01, t * 0.03);
    // city life
    cars.forEach(c => { c.c.position.x = -300 + ((((c.x0 + c.v * t)) % 600) + 600) % 600; });
    bridgeCars.forEach(c => { c.c.position.z = RIV0 - 10 + ((((c.z0 + c.v * t) % 160) + 160) % 160); });
    boats.forEach(b => { b.g.position.set(b.x0 + b.v * t, CITY + Math.sin(t * 1.3 + b.x0) * 0.15, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; });
    riversideWalkers.forEach(w => w.p.position.set(-150 + ((((w.x0 + w.v * t) % 300) + 300) % 300), CITY + Math.abs(Math.sin(t * 6 + w.ph)) * 0.08, w.z));

    // S0 family + stakes
    familyG.visible = t < T0(3);
    owner.position.x = inS(t, 0) ? lerp(-3, 0, uS(t, 0)) : 0;
    owner.rotation.y = 0.0;
    famP.forEach((p, n) => { p.position.y = GY + (inS(t, 0) ? Math.abs(Math.sin(t * 6 + n)) * 0.06 : 0); p.position.x = [1.6, 2.4, -1.4, -2.2][n] + (inS(t, 0) ? lerp(-3, 0, uS(t, 0)) : 0); });
    stakes.forEach(s => (s.visible = t < T0(6)));
    // bungalow
    bungG.visible = inS(t, 1, 2);
    if (bungG.visible) {
      const bk = inS(t, 1) ? prog(t, wBung - 0.5, 0.9, ease.back) : 1;
      bungMain.scale.x = Math.max(0.001, 60 * bk); bungRoof.scale.x = Math.max(0.001, 60.8 * bk);
      bungExt.forEach((g, k) => { const e = inS(t, 2) ? prog(t, wSteep - 0.4 + k * 0.3, 0.45, ease.back) : 0; g.visible = e > 0.001; g.scale.set(1, Math.max(0.001, e), 1); g.position.y = (1 - e) * 3; });
    }
    // lift shaft demo
    shaftG.visible = inS(t, 3, 4);
    if (shaftG.visible) {
      const cy = inS(t, 3) ? lerp(0.2, 6.4, prog(t, T0(3) + 0.2, 3.6, ease.inOut)) : 6.4;
      cabin.position.y = cy; cabin.visible = inS(t, 3);
      const sq = inS(t, 3) ? 1 - 0.12 * prog(t, wHides - 0.3, 0.6) : 1; cabin.scale.set(sq, 1, sq);
      shaftMat.opacity = inS(t, 3) ? lerp(0.45, 0.85, prog(t, wTiny - 0.2, 1.2)) : 0.85 * (1 - prog(t, wTwist + 0.3, 0.9));
      const fall = inS(t, 4) ? prog(t, wTwist, 0.9, ease.in) : 0;
      shaftWalls.forEach(p => (p.children[0].rotation.x = 0, p.rotation.x = 0, p.children[0].position.y = 5, p.children[0].position.z = 0, p.children[0].rotation.set(-fall * Math.PI / 2 * 0.98, 0, 0), p.children[0].position.set(0, 5 * Math.cos(fall * Math.PI / 2 * 0.98), -5 * Math.sin(fall * Math.PI / 2 * 0.98))));
      shaftFrame.forEach(r => kit.growRod(r, 1 - fall));
    }
    // house core
    const coreOn = t >= T0(6);
    house.visible = coreOn || inS(t, 4, 5);
    coreG.visible = boxFloor.visible = bedG.visible = coreOn;
    cyl.visible = coreOn; shelfG.visible = coreOn;
    plat.visible = inS(t, 4) ? t > wTwist + 0.1 : t >= T0(4);
    plat.position.y = platY(t);
    platOwner.rotation.y = Math.PI / 2 + (inS(t, 17) ? Math.sin(t * 0.8) * 0.3 : 0);
    // books pop in (S7)
    const bkKey = t < T0(7) ? 0 : t >= T0(8) ? 1 : Math.round(t * 30);
    if (bkKey !== bookMesh.userData.k) { bookMesh.userData.k = bkKey; reinstance(bookMesh, (o, i, d) => { const k = bkKey === 1 ? 1 : bkKey === 0 ? 1 : 0.25 + 0.75 * prog(t, T0(7) + 0.1 + o.row * 0.12 + (o.x - SHX0) * 0.05, 0.35, ease.back); d.scale.set(o.s[0], Math.max(0.001, o.s[1] * k), o.s[2]); }); }
    // shelf in S6 starts mostly empty (books pop in S7)
    bookMesh.visible = t >= T0(6);
    rodX.visible = rodZ.visible = inS(t, 5);
    if (inS(t, 5)) { kit.growRod(rodX, prog(t, w3 - 0.2, 0.5)); kit.growRod(rodZ, prog(t, wHalf - 0.2, 0.5)); }
    floorPeople.forEach(p => (p.visible = inS(t, 17)));
    // volumes
    const k1 = dropK(t, 0), k2 = dropK(t, 1), k3 = dropK(t, 2);
    caveG.visible = k1 > 0.001 && !cutaway(t); caveG.position.y = (k1 - 1) * 3.2;
    glassG.visible = k2 > 0.001 && !cutaway(t); glassG.position.y = (1 - k2) * 14;
    boxG.visible = k3 > 0.001 && !cutaway(t);
    const sag = sagK(t);
    boxG.position.y = (1 - k3) * 26;
    upIn.position.set(-upperPivot.x, -upperPivot.y - 0.55 * sag + (inS(t, 12) ? Math.sin(t * 30) * 0.03 * sag : 0), -upperPivot.z);
    upperG.rotation.z = -0.03 * tiltK(t) + (inS(t, 15) && t > wCable + 0.4 ? Math.sin((t - wCable) * 14) * 0.004 * Math.max(0, 1 - (t - wCable - 0.4)) : 0);
    caveGlow.forEach((m, n) => (m.material.opacity = inS(t, 9) ? 0.75 * prog(t, wCave - 0.2 + n * 0.15, 0.4) : (t >= T0(10) ? 0.55 : 0)));
    // glass panes slide open (south side) S10
    const sl = inS(t, 10) ? prog(t, wGlass, 1.0, ease.inOut) : 0;
    panes.forEach(p => { p.m.position.x = p.x + (p.sgn > 0 && p.k % 2 === 0 ? sl * 1.9 : 0); });
    // portholes punch through (S11)
    const pkey = t < T0(11) ? 0 : t >= T0(12) ? 1 : Math.round(t * 30);
    if (pkey !== portMesh.userData.k) { portMesh.userData.k = pkey; const kf = o => pkey === 1 ? 1 : pkey === 0 ? (t >= T0(12) ? 1 : 0) : prog(t, wPort - 1.0 + o.d * 1.4, 0.3, ease.back);
      for (const m of [portMesh, rimMesh]) reinstance(m, (o, i, d) => { const k = Math.max(0.001, kf(o)); d.scale.set(o.s[0] * k, o.s[1] * k, 1); }); }
    portMesh.visible = rimMesh.visible = t >= T0(11);
    cracks.forEach((c, k) => (c.visible = inS(t, 12) && t > wFloat - 0.3 + k * 0.05 || (inS(t, 13) && t < wBeam + 0.6)));
    // beam + hangers
    const bk = beamK(t); beamG.visible = t >= T0(13); beamG.position.x = (1 - bk) * 40;
    hangers.forEach((h, n) => kit.growRod(h, t < T0(13) ? 0 : inS(t, 13) ? prog(t, wBeam + 0.1 + n * 0.1, 0.4) : 1));
    // L-frame
    const lk = t < T0(14) ? 0 : inS(t, 14) ? prog(t, wFrame - 0.6, 0.7, ease.out) : 1;
    lfG.visible = lk > 0.001; lfLeg.scale.y = Math.max(0.001, (LF.y + 0.7 - GY) * lk); lfArm.visible = lk > 0.95; lfHang.forEach(h => kit.growRod(h, lk > 0.95 ? 1 : 0));
    // cable
    anchor.visible = t >= T0(15) - 0.01; kit.growRod(cable, cableK(t)); cable.visible = cableK(t) > 0.001;
    cableMat.color.setRGB(1, 0.69 + 0.3 * (inS(t, 15) ? Math.sin(t * 12) ** 2 : 0), 0.18);
    tipArrow.visible = inS(t, 15) && t > wSeesaw - 0.2 && t < wCable + 0.6;
    tipArrow.position.set(BEAM.x0 + 0.6, BEAM.y + 2.6 + 0.3 * Math.sin(t * 9) + 0.45 * tiltK(t), 0);
    loadArrows.forEach(g => { g.visible = inS(t, 12) && t > wHeavy - 0.2; const k = (t * 1.5 + g.userData.x * 0.1) % 1; g.position.set(g.userData.x, TOP + 3 - k * 1.4, -BZ - 0.8); });
    // x-ray / cutaway materials
    const xr = xray(t);
    boxMat.opacity = xr ? 0.22 : 1; boxMat.depthWrite = !xr;
    caveMat.opacity = inS(t, 17) ? 0.35 : 1; caveMat.depthWrite = !inS(t, 17);
    const glowK = inS(t, 14) ? 0.5 + 0.5 * Math.sin(t * 8) : 0;
    cylMat.emissive.setRGB(0.2 * glowK * (t > wTower - 0.3 ? 1 : 0), 0.35 * glowK * (t > wTower - 0.3 ? 1 : 0), 0.5 * glowK * (t > wTower - 0.3 ? 1 : 0));
    frameMat.emissive.setRGB(0.6 * glowK * (t > wFrame - 0.3 ? 1 : 0), 0.4 * glowK * (t > wFrame - 0.3 ? 1 : 0), 0);
    beamMat.emissive.setRGB(inS(t, 13) || inS(t, 15) ? 0.35 + 0.15 * Math.sin(t * 9) : 0, inS(t, 13) || inS(t, 15) ? 0.12 : 0, 0);
  });

  // Gus (S16 gag, S19 ending)
  on(t => {
    gus.visible = false; gagG.visible = inS(t, 16);
    if (inS(t, 16)) {
      gus.visible = true; gus.scale.setScalar(0.6);
      const tOn = wPuppet - 0.3, tBig = wEagle - 0.35, tCat = wCat - 0.4, tRun = wCat + 0.15, tBow = tRun + 0.6;
      // lamp on
      const lk = prog(t, tOn, 0.25);
      beamCone.material.opacity = 0.16 * lk; glowSpot.material.opacity = 0.95 * lk;
      // Gus walks in, then poses (wings spread, flapping slowly) to make the eagle
      const walk = prog(t, T0(16), 0.8, ease.out);
      const pose = prog(t, tBig, 0.4, ease.back);
      gus.position.set(GUSC.x - 1.2 + 1.2 * walk, Math.abs(Math.sin(t * 10)) * 0.05 * (1 - walk) + 0.25 * pose * (t < tBow ? 1 : 1 - prog(t, tBow, 0.3)), GUSC.z);
      const toCam = Math.atan2(-(camera.position.z - gus.position.z), camera.position.x - gus.position.x);
      let rotY = lerp(0, toCam + 0.6, walk);
      gusWings.forEach(w => (w.rotation.x = w.userData.side * (0.15 + pose * (1.2 + 0.25 * Math.sin(t * 7)) * (t < tBow ? 1 : 1 - prog(t, tBow, 0.3)))));
      if (gusTail) gusTail.rotation.z = 0.25 + pose * 0.5;
      // bow at the end
      const bow = t > tBow ? Math.sin(Math.min(1, (t - tBow) / 0.7) * Math.PI) : 0;
      gus.rotation.set(0, rotY, -0.6 * bow);
      // shadows on the wall: small pigeon blob, then a giant eagle
      const sp = lk * (1 - pose);
      pigMat.opacity = 0.85 * sp; pigSh.scale.set(1.5, 0.75, 1); pigSh.position.x = gus.position.x - 0.4;
      const eg = lk * pose * (t < tBow ? 1 : 1 - prog(t, tBow, 0.4));
      eagleMat.opacity = 0.9 * eg; const es = lerp(1.1, 2.0, pose) * (1 + 0.04 * Math.sin(t * 7)); eagleSh.scale.set(2.3 * es, 1.15 * es, 1); eagleSh.position.set(gus.position.x - 0.3, 1.55, WALLZ - 0.05);
      // the cat: strolls in from the left, sees the eagle, leaps, bolts for the courtyard
      const cIn = prog(t, tCat - 1.2, 1.2, ease.out), jump = t > tCat ? Math.sin(clamp((t - tCat) / 0.45) * Math.PI) : 0, run = prog(t, tRun, 0.9, ease.in);
      const cxp = lerp(GUSC.x - 3.6, GUSC.x - 1.9, cIn), czp = lerp(GUSC.z + 0.9, -BZ - 6, run);
      kitty.position.set(cxp + (t > tRun ? -run * 1.5 : 0), jump * 0.7, t > tRun ? czp : GUSC.z + 0.9);
      kitty.rotation.y = t > tRun ? Math.PI / 2 + 0.25 : (t > tCat ? 0.2 : 0);
      const fz = t > tCat && t < tRun;
      kitty.userData.body.scale.set(1, fz ? 1.25 : 1, 1); kitty.userData.body.position.y = fz ? 0.36 : 0.3;
      kitty.userData.tail.rotation.z = fz ? 0.05 : 0.5 + Math.sin(t * 3) * 0.2;
      kitty.userData.legs.forEach((l, n) => (l.rotation.z = (t < tCat || t > tRun) ? Math.sin(t * (t > tRun ? 26 : 9) + n * Math.PI / 2) * 0.6 : 0));
      dust.visible = t > tRun;
      if (dust.visible) reinstance(dust, (o, i, d) => { const a = t - tRun; d.position.set(cxp + Math.cos(o.a) * a * o.v * 0.8, 0.1 + Math.abs(Math.sin(o.a)) * a * 0.6, GUSC.z + 0.9 - a * 1.2 + Math.sin(o.a) * 0.3); d.scale.setScalar(Math.max(0.001, 1 - a * 0.7)); });
    } else if (t >= T0(19) - 0.02) {
      gus.visible = true; gus.scale.setScalar(0.86);
      const k = prog(t, T0(19), 0.7, ease.out);
      gus.position.set(GP.x + lerp(-4, 0, k), GP.y + lerp(2.5, 0, k) + (k < 1 ? Math.sin(k * Math.PI) * 0.8 : 0), GP.z);
      gus.userData.flap(t, k < 0.98);
      if (gusTail) gusTail.rotation.z = 0.25;
      const dx = camera.position.x - gus.position.x, dz = camera.position.z - gus.position.z;
      gus.rotation.set(0, Math.atan2(-dz, dx) + 0.5 + Math.sin(t * 2.4) * 0.1 * (k > 0.98 ? 1 : 0), 0);
    }
  });

  // ---------------- camera ----------------
  const post = (t, cam, i) => {
    for (const e of hud) { if (t >= e.t0 && t < e.t1) hudP(e.s, cam, e.sx, e.sy, e.frac, prog(t, e.t0, 0.35, ease.back)); else e.s.visible = false; }
    const py = platY(t); floorL.userData.set(py < 1.5 ? 'KITCHEN' : py < 4.8 ? 'LIVING ROOM' : 'BEDROOMS');
    if (gus.visible && t >= T0(19) + 0.5) {
      const lf = cam.fov; cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / cam.aspect)); cam.updateProjectionMatrix();
      gus.updateMatrixWorld(true); const hp = gus.localToWorld(V3(0.7, 1.4, 0)).project(cam); cam.fov = lf; cam.updateProjectionMatrix();
      hudP(nextB, cam, clamp(hp.x + 0.2, -0.8, 0.45), -0.25, 0.056, prog(t, T0(19) + 0.5, 0.35, ease.back));
    } else nextB.visible = false;
  };
  const dir = makeDirector(anim, camera, post);
  // S0 hook: skim the river, up the avenue, then race low up the vineyard rows to the empty hilltop
  dir.add({ t0: 0, fov: 66, path: (u, t) => {
    const k = 1 - Math.pow(1 - u, 1.35), z = lerp(300, 34, k), x = Math.sin(u * 7) * 2.2;
    const y = Math.max(ySlope(z), CITY) + 2.6 + 5.5 * sm((u - 0.55) / 0.45) + Math.sin(t * 5) * 0.2;
    const look = V3(x * 0.5, ySlope(z - 45) + 2.5, z - 45).lerp(V3(0, 3.6, 9), sm((u - 0.6) / 0.4));
    return { pos: [x, y, z], look: look.toArray(), roll: 0.12 * Math.sin(t * 2.2) * (1 - sm((u - 0.7) / 0.3)) };
  } });
  // S1 bungalow slides out
  dir.add({ t0: T0(1), fov: 58, path: u => { const k = C(u), a = lerp(1.15, -0.15, k), r = lerp(26, 19, k); return { pos: [Math.sin(a) * r, lerp(9, 5.5, k), 12 + Math.cos(a) * r], look: [0, 4, 12] }; } });
  // S2 the bungalow sprawls down the slope (side view)
  dir.add({ t0: T0(2), fov: 60, path: u => { const k = C(u); return { pos: [lerp(46, 40, k), lerp(8, -2, k), lerp(26, 62, k)], look: [8, lerp(0, -10, k), lerp(30, 56, k)] }; } });
  // S3 tiny lift box rising in its shaft
  dir.add({ t0: T0(3), fov: 52, path: (u, t) => { const k = C(u), cy = cabin.position.y, a = lerp(-0.2, 1.3, k), r = lerp(5.5, 4.4, k); return { pos: [PLX + Math.sin(a) * r, cy + lerp(0.6, 2.2, k), -Math.cos(a) * r], look: [PLX, cy + 1.1, 0] }; } });
  // S4 walls fall away, the open platform rises
  dir.add({ t0: T0(4), fov: 58, path: (u, t) => { const k = C(u), a = lerp(-1.6, 0.3, k), r = lerp(7.5, 5.8, k), py = platY(t); return { pos: [PLX + Math.sin(a) * r, py + lerp(0.8, 3.4, k), Math.cos(a) * -r], look: [PLX, py + 0.7, 0] }; } });
  // S5 from above: 3 x 3.5 m
  dir.add({ t0: T0(5), fov: 58, path: u => { const k = C(u), a = lerp(1.2, -1.2, k), r = lerp(5.5, 3.6, k); return { pos: [PLX + Math.sin(a) * r, lerp(12, 7.2, k), -Math.cos(a) * r], look: [PLX, 3, 0] }; } });
  // S6 cutaway from the courtyard: follow the platform up through three floors
  dir.add({ t0: T0(6), fov: 60, path: (u, t) => { const k = C(u), py = platY(t); return { pos: [lerp(10, 6, k), py + 1.9, lerp(-11, -9.5, k)], look: [PLX, py + 0.9, 0.5] }; } });
  // S7 climb the full-height bookshelf
  dir.add({ t0: T0(7), fov: 56, path: (u, t) => { const k = C(u); return { pos: [lerp(1.0, 5.5, k), lerp(0.9, 9.4, k), -5.2], look: [lerp(2.4, 4.0, k), lerp(1.1, 8.0, k), SHZ] }; } });
  // S8 three houses drop in, one above the other
  dir.add({ t0: T0(8), fov: 60, path: u => { const k = C(u), a = lerp(2.2, 2.95, k), r = lerp(33, 26, k); return { pos: [Math.sin(a) * r, lerp(13, 8, k), Math.cos(a) * r], look: [0, lerp(5, 6, k), 0] }; } });
  // S9-S11 one rising crane shot: cave -> glass -> box with portholes
  dir.add({ t0: T0(9), fov: 56, path: (u, t) => { const k = C(u); return { pos: [lerp(-11, 10, k), lerp(1.4, 9.6, sm(u)), lerp(-10.5, -11.5, k) + Math.sin(u * 9) * 0.6], look: [lerp(-6, 5, k), lerp(1.3, 8.0, sm(u)), -BZ] }; } });
  // S12 low in the courtyard looking up: the heavy box sags onto the glass
  dir.add({ t0: T0(12), fov: 60, path: (u, t) => { const k = C(u); return { pos: [lerp(11, -4, k), lerp(0.8, 1.6, k), lerp(-10.5, -9, k)], look: [lerp(5, -2, k), 6.6, -BZ] }; } });
  // S13 above the roof: the beam slides in, hangers grab the box
  dir.add({ t0: T0(13), fov: 60, path: u => { const k = C(u), a = lerp(-2.0, -1.0, k), r = lerp(20, 15, k); return { pos: [-3 + Math.sin(a) * r, lerp(16, 13.5, k), Math.cos(a) * r], look: [-3, 9.5, 0] }; } });
  // S14 x-ray: stair tower, then the steel frame on the far side
  dir.add({ t0: T0(14), fov: 58, path: (u, t) => { const k = C(u); return { pos: [lerp(-15, 18, k), lerp(6.5, 9.5, k), lerp(-15, -13, k)], look: [lerp(CYL.x, LF.x, sm(u)), lerp(5.5, 7.5, k), lerp(CYL.z, 2, k)] }; } });
  // S15 west end: the beam tips, the cable ties it down to the block
  dir.add({ t0: T0(15), fov: 60, path: u => { const k = C(u); return { pos: [lerp(-5, -16, k), lerp(1.6, 3.2, k), lerp(-18, -12.5, k)], look: [lerp(-11, -14, k), lerp(4.8, 6.6, k), 0] }; } });
  // S16 Gus in the cave: shadow show
  dir.add({ t0: T0(16), fov: 54, path: (u, t) => { const k = C(u); return { pos: [GUSC.x + lerp(1.9, -1.9, k), lerp(1.35, 0.85, k) + Math.sin(t * 3) * 0.05, lerp(-2.3, -1.3, k)], look: [GUSC.x + lerp(0.2, -0.9, k), 1.25, GUSC.z + 1.0] }; } });
  // S17 x-ray orbit: the platform rides through the house
  dir.add({ t0: T0(17), fov: 58, path: (u, t) => { const k = C(u), a = lerp(Math.PI - 1.1, Math.PI + 0.2, k), r = lerp(21, 15, k); return { pos: [2 + Math.sin(a) * r, lerp(9, 5.5, k), Math.cos(a) * r], look: [2, 4.8, 0] }; } });
  // S18 golden reveal from behind the house, city and river below
  dir.add({ t0: T0(18), fov: 58, path: u => { const k = C(u), a = lerp(Math.PI + 0.8, Math.PI + 0.05, k), r = lerp(34, 26, k); return { pos: [Math.sin(a) * r, lerp(14, 9, k), Math.cos(a) * r], look: [0, lerp(3, 5, k), 6] }; } });
  // S19 alongside Gus on the lawn (house behind him), he faces the camera
  const ENDD = 7.8;
  dir.add({ t0: T0(19), fov: 50, path: (u, t) => {
    const a = lerp(0.75, 0.05, u), c = V3(GP.x, GP.y + 0.55, GP.z);
    return { pos: [c.x + Math.sin(a) * ENDD, c.y + 2.6, c.z + Math.cos(a) * ENDD], look: [c.x, c.y + 1.5, c.z] };
  } });

  dir.punch([wReach, wSprawl, wTiny, wRoom, w3, wHalf, wLevels, wStack, wPort, wHeavy, wBeam, wCable, wEagle, w1998, wName].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.t0, type: 'pop' }));
  sfx.push({ t: T0(19) + 0.5, type: 'pop' }, { t: wHeavy + 0.5, type: 'thud' }, { t: wTwist + 0.9, type: 'thud' }, { t: wCable + 0.5, type: 'thud' }, { t: wEagle, type: 'ding' }, { t: T0(18) + 0.3, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- sanity: end-frame Gus framing in the portrait frustum ----------------
  { const realFov = f => THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f / 2)) / camera.aspect));
    for (const t of [T0(19) + 0.8, T0(19) + 2, DUR - 0.034]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf = camera.fov; camera.fov = realFov(lf); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); gus.updateMatrixWorld(true);
      const pts = []; gus.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pts.push(V3(pa.getX(i), pa.getY(i), pa.getZ(i)).applyMatrix4(o.matrixWorld).project(camera)); });
      const xs = pts.map(p => p.x), ys = pts.map(p => p.y), w = (Math.max(...xs) - Math.min(...xs)) / 2, top = (1 - Math.max(...ys)) / 2, bot = (1 - Math.min(...ys)) / 2;
      const fwd = new THREE.Vector3(1, 0, 0).applyQuaternion(gus.quaternion), toCam = camera.position.clone().sub(gus.position).setY(0).normalize();
      console.error(`GUS t=${t.toFixed(2)} width ${(w * 100).toFixed(1)}% top ${(top * 100).toFixed(1)}% bottom ${(bot * 100).toFixed(1)}% centre ${((top + bot) / 2 * 100).toFixed(1)}% facing ${fwd.dot(toCam).toFixed(2)}`);
      camera.fov = lf; camera.updateProjectionMatrix();
    } }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
