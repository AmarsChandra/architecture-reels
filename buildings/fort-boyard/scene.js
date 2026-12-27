// Fort Boyard — scene + shot list. One block per script sentence (S[i] = timing of sentence i).
import { fm, stoneTexture, seaPatch, spray, rowBoat, animRow, ship, house, withFollow, liveLabel, bandGuard,
  stadiumAt, stadiumPer, stadiumRingGeo, arrow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  if (renderer) renderer.localClippingEnabled = true;
  scene.fog.near = 380; scene.fog.far = 1500;
  const inS = (t, a, b) => t >= T0(a) && t < (b == null ? (S[a + 1] ? T0(a + 1) : 1e9) : (S[b] ? T0(b) : 1e9));

  // ---------------- fort dimensions (m): 68 x 31 stadium, 20 m walls ----------------
  const A = 18.5, R = 15.5, WT = 7, RI = R - WT;      // straight half-length, end radius, wall thickness
  const PB = 2.0;                                      // platform top = wall base
  const NC = 10, CH = 2.0, WH = NC * CH;               // 10 drawn courses of 2 m = 20 m
  const TOPY = PB + WH, PARH = 1.2;                    // wall top, parapet height
  const PER = stadiumPer(A, R);
  const SAND_Y = -0.9;                                 // sandbank top
  const AIX = V(150, 0, 0), OLE = V(-150, 0, 0);       // islands (compressed distances)

  // ---------------- sky: low-poly clouds ----------------
  const cloudMat = kit.mat(0xffffff, { unique: true, roughness: 1 }); cloudMat.flatShading = true; cloudMat.fog = false;
  const rCl = rng(77), clouds = [];
  for (let n = 0; n < 46; n++) {
    const g = new THREE.Group(), a = rCl() * Math.PI * 2, d = 500 + rCl() * 900; g.position.set(Math.cos(a) * d, 160 + rCl() * 200, Math.sin(a) * d); scene.add(g);
    for (let q = 0; q < 4; q++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), cloudMat); m.scale.set(35 + rCl() * 35, 14 + rCl() * 10, 26 + rCl() * 26); m.position.set((q - 1.5) * 40, rCl() * 10, rCl() * 20); g.add(m); }
    clouds.push({ g, a, d, y: g.position.y });
  }

  // ---------------- sea ----------------
  const farSea = kit.water(scene, [6000, 6000], [0, -1.6, 0]); farSea.material = new THREE.MeshStandardMaterial({ color: 0x3f86ad, roughness: 0.5 });
  const sea = seaPatch(scene, 380, 112, 0x3a83ac);
  const seaL = t => {
    if (t < T0(1)) return -1.35;
    if (t < T0(2)) return -0.2;
    if (t < T0(4)) return -1.35;
    if (t < T0(5)) return lerp(-1.35, 0.3, prog(t, T0(4), 1.2));
    if (t < T0(8)) return -1.3;
    if (t < T0(9)) return -0.5 + 1.1 * Math.sin((t - T0(8)) * 3.2);
    return 0.0;
  };
  const seaA = t => inS(t, 4) ? 1.6 : t < T0(1) ? 1.15 : inS(t, 15) ? 1.2 : 0.75;
  const spr = spray(kit, scene, s => rng(s), 3200);
  const burst = (t0, p, dir, n = 40, speed = 9, o = {}) => spr.userData.add({ t0, p, dir, n, speed, ...o });

  // ---------------- sandbank ----------------
  const sandMat = fm(kit, 0xd9c48f);
  const sandbank = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.08, 1.2, 40), sandMat);
  sandbank.scale.set(52, 1, 30); sandbank.position.y = SAND_Y - 0.6; sandbank.receiveShadow = true; scene.add(sandbank);
  const ripples = [];
  { const rr = rng(4); for (let n = 0; n < 40; n++) { const a = rr() * Math.PI * 2, d = Math.sqrt(rr()); const m = kit.box(scene, [3 + rr() * 4, 0.12, 0.35], 0, [Math.cos(a) * 46 * d, SAND_Y - 0.05, Math.sin(a) * 26 * d], { material: fm(kit, 0xc9b27c) }); m.rotation.y = rr(); m.castShadow = false; ripples.push(m); } }

  // ---------------- islands ----------------
  const battery = {};
  function island(c, side, seed) {
    const g = new THREE.Group(); g.position.copy(c); scene.add(g);
    const r = rng(seed);
    const beach = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.1, 2.2, 28), fm(kit, 0xe2cf98)); beach.scale.set(66, 1, 78); beach.position.y = -0.9; beach.receiveShadow = true; g.add(beach);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.04, 2.4, 28), fm(kit, 0x8fc26e)); top.scale.set(58, 1, 70); top.position.y = 1.3; top.receiveShadow = true; g.add(top);
    for (let n = 0; n < 34; n++) { const a = r() * Math.PI * 2, d = 0.25 + r() * 0.65; kit.tree(g, [Math.cos(a) * 52 * d + side * 10, 2.5, Math.sin(a) * 62 * d], 1.4 + r()); }
    const wallC = [0xf3ede0, 0xece2cf, 0xf6f0e4], roofC = [0xc0603f, 0xb5563c, 0xcf7450];
    for (let n = 0; n < 14; n++) house(kit, g, [side * (18 + (n % 4) * 9) + r() * 3, -22 + Math.floor(n / 4) * 14 + r() * 3], 7 + r() * 3, 5.5, 4 + r() * 2, wallC[n % 3], roofC[n % 3], (r() - 0.5) * 0.3).position.y = 2.5;
    // gun battery on the inner shore, facing the gap
    const b = new THREE.Group(); b.position.set(-side * 50, 2.5, 0); g.add(b);
    kit.box(b, [12, 3.2, 18], 0, [0, 0, 0], { material: fm(kit, 0xb9ad98) });
    kit.box(b, [12.4, 0.6, 18.4], 0, [0, 3.2, 0], { material: fm(kit, 0x9d927f) });
    const guns = [];
    for (const z of [-5, 0, 5]) {
      const gp = new THREE.Group(); gp.position.set(-side * 4.5, 4.3, z); b.add(gp);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 4.4, 10), fm(kit, 0x2f3338)); barrel.rotation.z = side * (Math.PI / 2 - 0.35); barrel.position.x = -side * 1.6; barrel.castShadow = true; gp.add(barrel);
      kit.box(gp, [2.2, 0.9, 1.8], 0, [0, -0.9, 0], { material: fm(kit, 0x6b4a2e) });
      guns.push({ gp, barrel, world: V(c.x - side * 54.5 - side * 2, 6.2, z) });
    }
    for (let k = 0; k < 4; k++) kit.person(b, [side * 2 + (k % 2) * 1.5, 3.8, -6 + k * 4], 1);
    battery[side] = guns;
    return g;
  }
  const aix = island(AIX, 1, 31), ole = island(OLE, -1, 32);
  // cottage on Aix for the Gus gag (door faces -x, toward the fort)
  const COT = V(AIX.x - 44, 2.5, 26);
  const cottage = house(kit, scene, [COT.x, COT.z], 8, 6, 4.5, 0xf6efe0, 0xb5563c, Math.PI / 2); cottage.position.y = 2.5;
  kit.box(scene, [0.2, 2.4, 1.4], 0, [COT.x - 3.05, 2.5, COT.z], { material: fm(kit, 0x7a4a2a) });
  const mailbox = kit.box(scene, [0.8, 0.6, 0.6], 0, [COT.x - 5, 3.8, COT.z - 2.8], { material: fm(kit, 0xd94a3a) });
  kit.box(scene, [0.15, 1.3, 0.15], 0, [COT.x - 5, 2.5, COT.z - 2.8], { material: fm(kit, 0x5a3e26) });
  const villager = kit.person(scene, [COT.x - 3.8, 2.5, COT.z - 0.6], 1.0);

  // ---------------- gulls ----------------
  const gulls = [];
  for (let n = 0; n < 14; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [0.9, 0.25, 0.25], 0, [0, 0, 0], { material: fm(kit, 0xf4f4f0), center: true });
    const wings = [];
    for (const s of [1, -1]) { const p = new THREE.Group(); g.add(p); kit.box(p, [0.5, 0.06, 1.1], 0, [0, 0, 0.55 * s], { material: fm(kit, 0xdfe3e6), center: true }); p.userData.s = s; wings.push(p); }
    gulls.push({ g, wings, r: 34 + (n % 5) * 10, h: 16 + (n % 4) * 7, w: 0.35 + (n % 3) * 0.1, ph: n * 0.9 });
  }

  // ---------------- ships ----------------
  const warship = ship(kit, scene, 0x2b2f3a); warship.scale.setScalar(1.3);
  const barges = [ship(kit, scene, 0x5a3b26), ship(kit, scene, 0x4a3322)];
  barges[0].scale.setScalar(0.7); barges[1].scale.setScalar(0.7);
  const BARGE = [V(-6, 0, 31), V(10, 0, -31)];
  barges.forEach((b, n) => { b.position.copy(BARGE[n]); b.rotation.y = n ? Math.PI : 0; });
  const limeBarge = ship(kit, scene, 0x6b4a2e); limeBarge.scale.setScalar(0.75); limeBarge.position.set(A + R + 13, 0, 0); limeBarge.rotation.y = Math.PI / 2;
  const limeMat = fm(kit, 0xefe6d2);
  for (let n = 0; n < 12; n++) kit.box(limeBarge, [2.2, 1.0, 1.4], 0, [-6 + (n % 6) * 2.4, 1.1 + Math.floor(n / 6) * 1.0, 0], { material: limeMat });
  const boats = []; for (let n = 0; n < 3; n++) boats.push(rowBoat(kit, scene, 3));

  // ---------------- naive rock dump (S2–S4) ----------------
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rockMats = [fm(kit, 0x8f8a82), fm(kit, 0x7a756e), fm(kit, 0xa39d93)];
  const pile = new THREE.Group(); scene.add(pile);
  const rocks = [], rP = rng(9), NR = 230;
  for (let i = 0; i < NR; i++) {
    const a = rP() * Math.PI * 2, d = Math.sqrt(rP()), h = 4.2 * (1 - d * d);
    const m = new THREE.Mesh(rockGeo, rockMats[i % 3]); const s = 1.0 + rP() * 1.3; m.scale.set(s * 1.2, s * 0.8, s);
    m.castShadow = m.receiveShadow = true; pile.add(m);
    const fin = V(Math.cos(a) * 24 * d, SAND_Y + 0.3 + h * rP(), Math.sin(a) * 12 * d);
    const src = BARGE[fin.z > 0 ? 0 : 1].clone().add(V((rP() - 0.5) * 10, 3, fin.z > 0 ? -3 : 3));
    rocks.push({ m, fin, src, rot: V(rP() * 3, rP() * 3, rP() * 3), v: V(fin.x * 0.5 + (rP() - 0.5) * 8, 6 + rP() * 8, fin.z * 0.8 + (rP() - 0.5) * 8), dl: rP() * 0.6 });
  }
  const crew0 = [];
  for (const [x, z] of [[-30, 16], [-27, 18], [-33, 14], [28, 15], [31, 13]]) crew0.push(kit.person(scene, [x, SAND_Y, z], 1));
  const bubGone = kit.bubble(scene, 'Gone?!', [0, 0, 0], 1.3); bubGone.visible = false;

  // ---------------- cutaway diorama (S5): the swallowed stone ----------------
  const DIO = V(0, 0, -900);
  const dio = new THREE.Group(); dio.position.copy(DIO); scene.add(dio); dio.visible = false;
  kit.box(dio, [140, 26, 40], 0, [0, -30, 0], { material: fm(kit, 0xcdb27a) });                 // sand body (top at -4)
  kit.box(dio, [140, 3, 40.2], 0, [0, -7, 0], { material: fm(kit, 0xd9c48f) });                  // sand top band
  const waterBox = new THREE.Mesh(new THREE.BoxGeometry(140, 10, 40), new THREE.MeshStandardMaterial({ color: 0x4f9cc4, transparent: true, opacity: 0.55, roughness: 0.3, depthWrite: false }));
  waterBox.position.set(0, 1, 0); dio.add(waterBox);
  const dioRocks = [], rD = rng(12);
  for (let i = 0; i < 260; i++) {
    const x = (rD() - 0.5) * 70, dep = 2 + rD() * 16 * (1 - (x / 38) ** 2);
    const m = new THREE.Mesh(rockGeo, rockMats[i % 3]); const s = 0.8 + rD() * 1.4; m.scale.set(s * 1.2, s * 0.8, s); m.rotation.set(rD() * 3, rD() * 3, 0);
    m.position.set(x, -4 - dep, 20 + rD() * 0.6); dio.add(m); dioRocks.push({ m, y0: m.position.y, ph: rD() * 6 });
  }
  const bubblesUp = [];
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), fm(kit, 0xe8f6fb)); dio.add(m); bubblesUp.push({ m, x: (rD() - 0.5) * 60, ph: rD() * 10, sp: 1.5 + rD() * 2 }); }
  const dioShip = ship(kit, dio, 0x5a3b26); dioShip.scale.setScalar(0.7); dioShip.position.set(-30, 6, 8);

  // ---------------- stone platform (S6–S8) ----------------
  const granTex = stoneTexture(rng, [170, 164, 154], 4); granTex.repeat.set(0.25, 0.5);
  const limeTex = stoneTexture(rng, [232, 220, 196], 5); limeTex.repeat.set(0.25, 0.5);
  const limeTex2 = stoneTexture(rng, [220, 206, 180], 6); limeTex2.repeat.set(0.25, 0.5);
  const cutPlane = new THREE.Plane(V(0, 0, -1), 1e5);
  const platMat = new THREE.MeshStandardMaterial({ map: granTex, roughness: 0.92 });
  const PLAY = [[R + 7.5, -3.8], [R + 6.5, -2.4], [R + 5.7, -1.0], [R + 5.0, 0.4]];   // [radius, y] stepped layers
  const platLayers = PLAY.map(([r, y], j) => { const m = new THREE.Mesh(stadiumRingGeo(A, r, 0, j === 3 ? PB - 0.4 : 1.4), platMat); m.position.y = y; m.castShadow = m.receiveShadow = true; scene.add(m); return { m, y }; });
  const stakes = [];
  for (let i = 0; i < 36; i++) { const p = stadiumAt(A, R + 7.5, i / 36 * PER * (R + 7.5) / R); const st = kit.box(scene, [0.3, 2.2, 0.3], 0, [0, 0, 0], { material: fm(kit, 0xff6b3d) }); stakes.push({ m: st, p }); }
  stakes.forEach((s, i) => { const p = stadiumAt(A, R + 7.5, i / 36 * stadiumPer(A, R + 7.5)); s.m.position.set(p.x, SAND_Y, p.z); });
  const arrowMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff5a20, emissiveIntensity: 0.4 });
  const arrows = [];
  arrows.push(arrow(kit, scene, [0, 12, 0], [0, 4, 0], 0.6, arrowMat));
  for (let i = 0; i < 8; i++) { const p = stadiumAt(A, R + 2, i / 8 * stadiumPer(A, R + 2)); arrows.push(arrow(kit, scene, [p.x * 0.45, 1.5, p.z * 0.45], [p.x * 1.15, -1.8, p.z * 1.15], 0.45, arrowMat)); }
  arrows.forEach(a => (a.visible = false));
  const platCrew = [];
  for (let i = 0; i < 10; i++) { const p = stadiumAt(A, R + 3, i / 10 * stadiumPer(A, R + 3)); platCrew.push(kit.person(scene, [p.x, PB, p.z], 1)); }

  // ---------------- the fort walls ----------------
  const courseMats = [new THREE.MeshStandardMaterial({ map: limeTex, roughness: 0.9, side: THREE.DoubleSide, clippingPlanes: [cutPlane] }), new THREE.MeshStandardMaterial({ map: limeTex2, roughness: 0.9, side: THREE.DoubleSide, clippingPlanes: [cutPlane] })];
  const courses = [];
  for (let k = 0; k < NC; k++) {
    const m = new THREE.Mesh(stadiumRingGeo(A, R - k * 0.03, RI, CH * 0.985), courseMats[k % 2]);
    m.position.y = PB + k * CH; m.castShadow = m.receiveShadow = true; scene.add(m); courses.push(m);
  }
  const corniceMat = new THREE.MeshStandardMaterial({ color: 0xd9ccb2, roughness: 0.9, side: THREE.DoubleSide, clippingPlanes: [cutPlane] });
  const cornice = new THREE.Mesh(stadiumRingGeo(A, R + 0.35, R - 1.2, 0.5), corniceMat); cornice.position.y = TOPY; cornice.castShadow = true; scene.add(cornice);
  const parapet = new THREE.Mesh(stadiumRingGeo(A, R + 0.1, R - 0.9, PARH), corniceMat); parapet.position.y = TOPY + 0.5; parapet.castShadow = true; scene.add(parapet);
  const PARTOP = TOPY + 0.5 + PARH;
  // courtyard floor + inner floors (seen in the cutaway)
  const yard = new THREE.Mesh(stadiumRingGeo(A, RI + 0.2, 0, 0.2), fm(kit, 0xbfb39c)); yard.position.y = PB; yard.receiveShadow = true; scene.add(yard);
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x9a7b5a, roughness: 0.9, side: THREE.DoubleSide, clippingPlanes: [cutPlane] });
  const floors = [7, 13.5].map(h => { const m = new THREE.Mesh(stadiumRingGeo(A, R - 0.6, RI + 0.6, 0.35), floorMat); m.position.y = PB + h; scene.add(m); m.visible = false; return m; });
  const wallCore = new THREE.Mesh(stadiumRingGeo(A, R - 1.0, RI + 1.0, WH - 0.2), new THREE.MeshStandardMaterial({ color: 0x3a3430, roughness: 1, side: THREE.BackSide, clippingPlanes: [cutPlane] }));
  wallCore.position.y = PB + 0.1; wallCore.visible = false; scene.add(wallCore);
  // interior props for the cutaway (front half only)
  const inside = new THREE.Group(); scene.add(inside); inside.visible = false;
  const soldiers = [];
  for (let L = 0; L < 3; L++) {
    const y = PB + [0.2, 7.35, 13.85][L];
    for (let i = 0; i < 9; i++) {
      const p = { x: 16 - i * 4, z: R - WT / 2, nx: 0, nz: 1 };
      if (L === 0 && i % 2 === 0) { kit.box(inside, [1.4, 1.2, 1.4], 0, [p.x + 1.2, y, p.z - 0.8], { material: fm(kit, 0x8a6240) }); const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.3, 10), fm(kit, 0x6b4a2e)); bar.position.set(p.x - 1.0, y + 0.65, p.z - 1.0); inside.add(bar); }
      if (L === 1 && i % 2 === 1) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 3.2, 10), fm(kit, 0x2f3338)); c.rotation.x = Math.PI / 2; c.position.set(p.x, y + 1.0, p.z + 1.0); c.lookAt(p.x + p.nx * 5, y + 1.0, p.z + p.nz * 5); c.rotateX(Math.PI / 2); inside.add(c); }
    }
    for (let k = 0; k < 6; k++) soldiers.push({ p: kit.person(inside, [0, y, 0], 1.0), L, y, s0: k * 6 + L * 3, v: (k % 2 ? 1 : -1) * (1.6 + (k % 3) * 0.3), dz: (k % 2 ? 1 : -1) * 1.2 });
    for (let x = -18; x <= 18; x += 6) kit.box(inside, [0.5, [6.8, 6.2, 6.0][L], WT - 1.4], 0, [x, y - 0.2, R - WT / 2], { material: fm(kit, 0xcbbd9f) });
  }
  const insideMeshes = []; inside.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.clippingPlanes = [cutPlane]; insideMeshes.push(o); } });

  // gun ports and windows on the outer face
  const portMat = fm(kit, 0x2a2622);
  const ports = [];
  for (const [y, n, w, h] of [[PB + 3.6, 34, 0.9, 1.3], [PB + 9.6, 40, 1.4, 1.5], [PB + 15.6, 40, 1.4, 1.5]]) {
    for (let i = 0; i < n; i++) {
      const p = stadiumAt(A, R - (y - PB) / CH * 0.03, (i + 0.5) / n * PER);
      const m = kit.box(scene, [w, h, 0.5], 0, [p.x + p.nx * 0.05, y, p.z + p.nz * 0.05], { material: portMat, center: true });
      m.rotation.y = Math.atan2(p.nx, p.nz); m.castShadow = false; ports.push({ m, y });
    }
  }
  // last stone gap + flag (S13)
  const lastGap = stadiumAt(A, R - 0.4, 2 * A + Math.PI * R + A - 4);   // on the -z straight? no: use +z side below
  const LS = { x: 4, z: R - 0.4 };
  const lastStone = kit.box(scene, [2.6, PARH, 1.0], 0, [0, 0, 0], { material: corniceMat, center: true });
  const flagPole = kit.rod(scene, [A + R - 3, PARTOP, 0], [A + R - 3, PARTOP + 9, 0], 0.12, 0, { material: fm(kit, 0x3b3b3b) });
  const flag = new THREE.Group(); scene.add(flag);
  [0x2a4ea0, 0xf4f4f0, 0xd23a32].forEach((c, n) => kit.box(flag, [1.2, 2.2, 0.08], 0, [0.6 + n * 1.2, -1.1, 0], { material: fm(kit, c), center: true }));
  // crane in the courtyard
  const cr = kit.crane(scene, [0, 0], 30, 24); cr.group.position.y = PB;
  const hookBlock = kit.box(scene, [2.4, 1.1, 1.3], 0, [0, 0, 0], { material: limeMat, center: true });
  const stack = []; for (let n = 0; n < 8; n++) stack.push(kit.box(scene, [2.4, 1.1, 1.3], 0, [-14 + (n % 4) * 2.6, PB + 0.2 + Math.floor(n / 4) * 1.1, 0], { material: limeMat }));
  const wallCrew = [kit.person(scene, [0, 0, 0], 1), kit.person(scene, [0, 0, 0], 1), kit.person(scene, [0, 0, 0], 1)];
  // dimension rods (S10–S11)
  const lineMat = kit.mat(0xffd34a, { unique: true, emissive: 0xffb400, emissiveIntensity: 0.5 });
  const rod68 = kit.rod(scene, [-A - R, TOPY + 3, R + 4], [A + R, TOPY + 3, R + 4], 0.35, 0, { material: lineMat });
  const rod31 = kit.rod(scene, [A + R + 4, TOPY + 3, -R], [A + R + 4, TOPY + 3, R], 0.35, 0, { material: lineMat });
  const rod20 = kit.rod(scene, [A + R + 3, PB, 6], [A + R + 3, TOPY, 6], 0.3, 0, { material: lineMat });
  [rod68, rod31, rod20].forEach(r => (r.visible = false));

  // ---------------- decay + restoration (S15–S16) ----------------
  const weeds = [], rW = rng(21);
  for (let i = 0; i < 46; i++) {
    const p = stadiumAt(A, R + 0.1, rW() * PER), y = rW() < 0.5 ? PARTOP : PB + 2 + rW() * 16;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7 + rW() * 0.6, 0), fm(kit, rW() < 0.5 ? 0x6f9a4a : 0x87a85a));
    m.position.set(p.x + p.nx * 0.3, y, p.z + p.nz * 0.3); m.scale.y = 0.7; scene.add(m); weeds.push(m);
  }
  const cracks = [];
  for (let i = 0; i < 16; i++) {
    const s = rW() * PER, p = stadiumAt(A, R + 0.03, s), y0 = PB + 1 + rW() * 14;
    const g = new THREE.Group(); scene.add(g);
    let x = 0, y = 0; for (let k = 0; k < 4; k++) { const dx = (rW() - 0.5) * 1.6, dy = 1.0 + rW() * 1.2; const c = kit.box(g, [0.16, Math.hypot(dx, dy), 0.08], 0, [x + dx / 2, y + dy / 2, 0], { material: fm(kit, 0x2a2622), center: true }); c.rotation.z = -Math.atan2(dx, dy); x += dx; y += dy; }
    g.position.set(p.x + p.nx * 0.08, y0, p.z + p.nz * 0.08); g.rotation.y = Math.atan2(p.nx, p.nz); cracks.push(g);
  }
  const falling = [];
  for (let i = 0; i < 6; i++) { const p = stadiumAt(A, R, 6 + i * 2.6); const m = kit.box(scene, [1.6, 0.8, 0.9], 0, [0, 0, 0], { material: corniceMat, center: true }); falling.push({ m, p, t: T0(15) + 1.0 + i * 0.4 }); }
  const scaff = new THREE.Group(); scene.add(scaff);
  const scaffMat = fm(kit, 0x9aa1a8), plankMat = fm(kit, 0xa9824f);
  const scaffRods = [];
  for (let x = -16; x <= 16; x += 4) scaffRods.push(kit.rod(scaff, [x, PB, R + 2], [x, TOPY + 1, R + 2], 0.12, 0, { material: scaffMat }));
  const planks = [];
  for (let y = PB + 3; y < TOPY; y += 3.5) { planks.push(kit.box(scaff, [33, 0.2, 1.6], 0, [0, y, R + 1.3], { material: plankMat })); scaffRods.push(kit.rod(scaff, [-16, y + 1.1, R + 2.1], [16, y + 1.1, R + 2.1], 0.08, 0, { material: scaffMat })); }
  const scaffCrew = []; planks.forEach((pl, n) => { for (let k = 0; k < 2; k++) scaffCrew.push({ p: kit.person(scene, [0, pl.position.y + 0.1, R + 1.2], 1), y: pl.position.y + 0.1, x0: -12 + k * 14 + n * 3, n }); });

  // ---------------- cannon fire ----------------
  const balls = [];
  const ballMat = fm(kit, 0x1e1e1e);
  for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), ballMat); m.visible = false; scene.add(m); balls.push(m); }
  const shots = [];   // {t0, from:V, to:V, dur, h}
  const fire = (t0, side, gi, toX, toZ, dur = 1.5, h = 22) => {
    const g = battery[side][gi], from = g.world.clone(), to = V(toX, 0, toZ);
    shots.push({ t0, from, to, dur, h });
    burst(t0, [from.x, from.y, from.z], [-side * 0.8, 0.4, 0], 30, 5, { spread: 0.9, life: 1.2, size: 1.6, floor: -10 });
    burst(t0 + dur, [toX, 0, toZ], [0, 1.6, 0], 50, 10, { spread: 0.6, life: 1.5, size: 1.4 });
  };
  // S1: short shots, splashes in the gap
  [[0.2, 1, 0], [0.6, -1, 1], [1.4, 1, 2], [1.9, -1, 0], [2.6, 1, 1], [3.1, -1, 2]].forEach(([dt, side, gi], n) =>
    fire(T0(1) + dt, side, gi, side * (52 - (n % 3) * 4), [-6, 2, 8][gi] + (n % 2) * 4, 1.2, 16));
  // S14: long shots that meet over the fort
  [[0.2, 1, 0], [0.5, -1, 1], [1.2, 1, 2], [1.6, -1, 0], [2.3, 1, 1], [2.7, -1, 2], [3.3, 1, 0]].forEach(([dt, side, gi], n) =>
    fire(T0(14) + dt, side, gi, -side * (30 + (n % 3) * 6), [-14, 22, 18][gi] * (n % 2 ? -1 : 1) + (gi - 1) * 30, 1.6, 40));
  // storm + hook spray
  for (let k = 0; k < 10; k++) burst(1.9 + k * 0.25, [70 - k * 5, 0.5, 8 + (k % 3) * 6], [0.2, 1.2, 0], 50, 9, { spread: 0.9, life: 1.3, size: 1.5 });
  for (let k = 0; k < 14; k++) { const a = k * 1.7; burst(T0(4) + 0.2 + k * 0.32, [Math.cos(a) * 30, 0.3, Math.sin(a) * 18], [Math.cos(a) * 0.3, 1.3, Math.sin(a) * 0.3], 70, 11, { spread: 0.9, life: 1.6, size: 1.8 }); }
  for (let tt = T0(15) + 0.2; tt < T0(16); tt += 0.5) { const s = (tt * 13) % PER, p = stadiumAt(A, R + 5.2, s); burst(tt, [p.x, 0.5, p.z], [p.nx * 0.2, 1.5, p.nz * 0.2], 50, 11, { spread: 0.8, life: 1.6, size: 1.5 }); }
  for (let tt = T0(17); tt < timing.duration + 1; tt += 0.7) { const s = (tt * 29) % PER, p = stadiumAt(A, R + 5.2, s); burst(tt, [p.x, 0.5, p.z], [p.nx * 0.2, 1.3, p.nz * 0.2], 34, 9, { spread: 0.8, life: 1.4, size: 1.3 }); }

  // ---------------- Gus + bubbles ----------------
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const letter = new THREE.Group(); scene.add(letter);
  kit.box(letter, [0.7, 0.04, 0.5], 0, [0, 0, 0], { material: fm(kit, 0xfaf6ea), center: true });
  kit.box(letter, [0.16, 0.06, 0.16], 0, [0, 0.02, 0], { material: fm(kit, 0xc8302a), center: true });
  const bubNot = kit.bubble(scene, 'Not me!', [0, 0, 0], 1.6); bubNot.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.0); bubNext.visible = false;

  // ---------------- HUD labels (pinned to the frame, clear of the caption band) ----------------
  const HUD = [];
  const hud = (o, fx, fy, frac) => { HUD.push({ o, fx, fy, frac }); o.visible = false; o.userData.k = 0; return o; };
  const L = (txt, fy, frac, opt = {}) => hud(kit.label(scene, txt, [0, 0, 0], 4, opt), 0, fy, frac);
  const TOP = 0.72, BOT = -0.7;
  const lblSea = L('OPEN SEA · SOFT SANDBANK', TOP, 0.065);
  const lblGap = L("GUNS CAN'T COVER THE GAP", TOP, 0.065);
  const lblDump = L('DUMP ROCK', TOP, 0.08);
  const lblSink = L('SOFT SAND: IT SINKS', BOT, 0.07, { color: '#ffd2c8' });
  const lbl1809 = L('1809 · WORK STOPS', TOP, 0.08, { color: '#ffd2c8' });
  const lbl75 = L('75,000 m³ OF STONE', TOP, 0.08), lblGone = L('SWALLOWED', BOT, 0.07, { color: '#ffd2c8' });
  const lblTake2 = L('TAKE TWO', TOP, 0.08);
  const lblPlat = L('STONE PLATFORM', TOP, 0.08), lblSpread = L('LOAD SPREADS OUT', BOT, 0.07);
  const lbl1848 = L('BASE DONE: 1848', TOP, 0.08);
  const lblLime = L('PALE LIMESTONE', TOP, 0.08);
  const lbl68 = L('68 m LONG', TOP, 0.08), lbl31 = L('31 m WIDE', BOT, 0.08);
  const lbl250 = L('250 SOLDIERS', TOP, 0.08), lbl20 = L('20 m WALLS', BOT, 0.08);
  const lblMail = L('FORT MAIL SERVICE', TOP, 0.07);
  const lbl1857 = L('FINISHED: 1857', TOP, 0.08);
  const lblRange = L('NEW GUNS REACH FARTHER', TOP, 0.065);
  const lblPrison = L('PRISON, THEN EMPTY', TOP, 0.075);
  const lbl1989 = L('RESTORED: 1989', TOP, 0.08);
  const title = L('FORT BOYARD', TOP, 0.1), sub = L("OFF ÎLE D'AIX, FRANCE · 1857", BOT, 0.055);
  const showHud = (o, t, a, b) => { const v = t >= a && t < b; o.visible = v; o.userData.k = v ? Math.max(0.001, prog(t, a, 0.45, ease.back)) : 0; };
  const pop = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) kit.popScale(o, prog(t, a, 0.45, ease.back)); };

  // ---------------- helpers ----------------
  const focusSun = (x, z, k) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + 120 * k, 200 - 140 * k, z + 140); };
  const nCourses = t => {
    if (t < T0(9)) return 0;
    if (t < T0(10)) return lerp(0.5, 4, prog(t, T0(9) + 0.2, D(9) - 0.3, ease.linear));
    if (t < T0(11)) return lerp(4, 7, prog(t, T0(10), D(10), ease.linear));
    if (t < T0(12)) return lerp(7, 10, prog(t, T0(11), 1.6, ease.out));
    return 10;
  };
  const GUSF = V(3.5, PARTOP, R - 0.35);   // Gus's final perch (outer edge of the +z parapet)
  const gusState = t => {
    if (inS(t, 12)) {
      const u = (t - T0(12)) / D(12);
      const land = V(COT.x - 6.0, 2.5, COT.z + 1.6);
      const fk = prog(t, T0(12), 2.6, ease.out);
      const p = V(lerp(COT.x - 46, land.x, fk), lerp(10, land.y, fk) + Math.sin(fk * Math.PI) * 3, lerp(COT.z - 22, land.z, fk));
      return { p, ry: fk > 0.98 ? -0.35 + Math.sin(t * 3) * 0.1 : -Math.atan2(land.z - (COT.z - 22), land.x - (COT.x - 46)), flap: fk < 0.98, letter: t < T0(12) + 2.7 };
    }
    if (t >= T0(18) - 0.1) {
      const k = prog(t, T0(18) - 0.1, 1.1, ease.out);
      return { p: V(GUSF.x + lerp(-10, 0, k), GUSF.y + lerp(0.8, 0, k) + Math.sin(k * Math.PI) * 0.4, GUSF.z + lerp(2.5, 0, k)), ry: -0.75 + Math.sin(t * 2.2) * 0.12 * (k > 0.98), flap: k < 0.98, letter: false };
    }
    return null;
  };

  // ---------------- timeline ----------------
  on(t => {
    const gk = prog(t, T0(17) - 0.3, 1.6);
    setGolden(gk);
    const atDio = inS(t, 5), atCot = inS(t, 12);
    focusSun(atDio ? DIO.x : atCot ? COT.x : 0, atDio ? DIO.z : atCot ? COT.z : 0, gk);

    const cp = camera.position;
    sea.visible = farSea.visible = !atDio;
    sea.userData.update(t, cp.x, cp.z, seaL(t), seaA(t));
    farSea.position.y = seaL(t) - 1.4;
    spr.userData.update(t);
    clouds.forEach((c, n) => { const a = c.a + t * (inS(t, 8) ? 0.02 : 0.004); c.g.position.set(Math.cos(a) * c.d, c.y, Math.sin(a) * c.d); });
    gulls.forEach((gl, n) => { const a = t * gl.w + gl.ph; gl.g.position.set(Math.cos(a) * gl.r, gl.h + Math.sin(t * 1.3 + n) * 1.5, Math.sin(a) * gl.r * 0.7); gl.g.rotation.y = -a - Math.PI / 2; gl.wings.forEach(w => (w.rotation.x = Math.sin(t * 9 + n) * 0.6 * w.userData.s)); gl.g.visible = !atDio; });

    // ships
    warship.visible = t < T0(2);
    if (t < T0(1)) { warship.position.set(55, Math.sin(t * 1.4) * 0.3, 60 - 20 * t); warship.rotation.set(Math.sin(t * 1.1) * 0.04, Math.PI / 2, Math.sin(t * 0.9) * 0.03); }
    else { const u = (t - T0(1)) / D(1); warship.position.set(-4, Math.sin(t * 1.4) * 0.3, lerp(70, -60, u)); warship.rotation.set(Math.sin(t * 1.1) * 0.04, Math.PI / 2, 0); }
    barges.forEach((b, n) => { b.visible = t >= T0(2) && t < T0(4); b.position.y = Math.sin(t * 1.3 + n) * 0.25 + (n ? 0 : 0); b.rotation.x = Math.sin(t * 1.1 + n) * 0.04; b.rotation.z = (t < T0(3) ? 0.06 : 0) * Math.sin(t * 2 + n); });
    limeBarge.visible = inS(t, 9); limeBarge.position.z = lerp(60, 4, prog(t, T0(9), 2.2, ease.out)); limeBarge.position.y = Math.sin(t * 1.3) * 0.2;
    boats.forEach((b, n) => {
      const on6 = inS(t, 6), on16 = inS(t, 15, 17);
      b.visible = on6 || on16;
      if (on6) { const k = prog(t, T0(6), D(6), ease.linear); b.position.set(lerp(-90 + n * 10, -34 + n * 4, k), seaL(t) + 0.2, 20 + n * 9); b.rotation.y = 0; }
      else if (on16) { const k = ((t - T0(15)) * 0.06 + n / 3) % 1; b.position.set(lerp(-50, 40, k), 0.2, R + 13 + n * 5); b.rotation.y = 0; }
      b.position.y += Math.sin(t * 2 + n) * 0.15; animRow(b, t);
    });

    // sandbank: exposed rippled sand at low tide
    ripples.forEach(r => (r.visible = seaL(t) < SAND_Y - 0.2));

    // rock dump (S2), sinking (S3), storm scatter (S4)
    const pileOn = t >= T0(2) && t < T0(5);
    const sink = t < T0(3) ? 0 : 3.2 * prog(t, T0(3) + 0.5, D(3) - 0.6, ease.inOut);
    rocks.forEach((r, i) => {
      const ta = T0(2) + 0.1 + (i / NR) * (D(2) - 0.5);
      r.m.visible = pileOn && t >= ta;
      if (!r.m.visible) return;
      const k = prog(t, ta, 0.55, ease.linear);
      const p = r.src.clone().lerp(r.fin, k); p.y += Math.sin(k * Math.PI) * 6;
      const jit = inS(t, 3) ? Math.sin(t * 17 + i) * 0.08 : 0;
      p.y -= sink * (0.7 + 0.3 * ((i * 7) % 5) / 4); p.x += jit;
      const dt = t - (T0(4) + 0.6 + r.dl);
      if (dt > 0) { p.add(r.v.clone().multiplyScalar(dt)); p.y -= 9.8 * dt * dt / 2; if (p.y < seaL(t) - 1.5) r.m.visible = false; }
      r.m.position.copy(p); r.m.rotation.set(r.rot.x * (1 - k) + (dt > 0 ? dt * 4 : 0), r.rot.y, r.rot.z);
    });
    crew0.forEach((p, n) => { p.visible = inS(t, 2, 4); p.position.y = SAND_Y + Math.abs(Math.sin(t * 6 + n)) * 0.1; p.rotation.z = inS(t, 3) ? Math.sin(t * 3 + n) * 0.15 : 0; });
    pop(bubGone, t, T0(3) + 1.6, T0(4)); bubGone.position.set(-29, SAND_Y + 2.6, 17);

    // diorama
    dio.visible = atDio;
    if (atDio) {
      const u = t - T0(5);
      dioRocks.forEach((r, i) => (r.m.position.y = r.y0 - 1.2 * prog(t, T0(5) + (i % 20) * 0.08, 2.4, ease.out)));
      bubblesUp.forEach(b => { const y = -4 + ((u * b.sp + b.ph) % 9); b.m.position.set(b.x + Math.sin(u * 2 + b.ph) * 0.6, y, 20.5); });
      dioShip.position.x = -30 + u * 6; dioShip.position.y = 6 + Math.sin(u * 1.5) * 0.2;
    }

    // platform: stakes (S6), layers drop in (S7), tide time-lapse (S8)
    stakes.forEach((s, i) => { const ta = T0(6) + 0.8 + i * 0.07; s.m.visible = t >= ta && t < T0(8); if (s.m.visible) s.m.scale.y = Math.max(0.01, prog(t, ta, 0.3, ease.back)); });
    platLayers.forEach((l, j) => {
      const ta = T0(7) + 0.1 + j * 0.75; l.m.visible = t >= ta;
      if (!l.m.visible) return;
      const k = prog(t, ta, 0.6, ease.in); l.m.position.y = l.y + (1 - k) * 12;
    });
    const arrOn = t >= T0(7) + 3.0 && t < T0(8);
    arrows.forEach((a, n) => { a.visible = arrOn && t > T0(7) + 3.0 + n * 0.06; if (a.visible) a.scale.setScalar(Math.max(0.01, prog(t, T0(7) + 3.0 + n * 0.06, 0.35, ease.back))); });
    arrowMat.emissiveIntensity = 0.4 + 0.5 * Math.sin(t * 8) ** 2;
    platCrew.forEach((p, n) => { p.visible = t >= T0(7) + 3.2 && t < T0(12); p.position.y = PB + Math.abs(Math.sin(t * 6 + n)) * 0.12; const q = stadiumAt(A, R + 3, n / 10 * stadiumPer(A, R + 3) + t * 1.2); p.position.x = q.x; p.position.z = q.z; });

    // walls
    const nc = nCourses(t);
    courses.forEach((c, k) => { c.visible = k < nc; const f = clamp(nc - k); c.position.y = PB + k * CH + (1 - ease.out(f)) * 2.5; });
    const done = nc >= 10 - 1e-3;
    cornice.visible = parapet.visible = done;
    yard.visible = t >= T0(9);
    ports.forEach(p => (p.m.visible = p.y < PB + nc * CH - 0.6));
    // crane + hook block (S9, S13)
    const craneOn = inS(t, 9, 11) || inS(t, 13);
    cr.group.visible = craneOn; hookBlock.visible = craneOn; stack.forEach(s => (s.visible = inS(t, 9, 11)));
    if (craneOn) {
      const topNow = inS(t, 13) ? PARTOP + 3 : PB + nc * CH + 2.5;
      let hp;
      if (inS(t, 13)) {
        const k = prog(t, T0(13) + 0.2, 2.2, ease.inOut);
        hp = V(lerp(-6, LS.x, k), lerp(TOPY + 9, PARTOP - PARH / 2 + 0.05, ease.inOut(clamp(k * 1.6 - 0.6))) + (k < 0.4 ? 0 : 0), lerp(0, LS.z, Math.min(1, k * 1.5)));
      } else {
        const cyc = ((t - T0(9)) / 2.4) % 1, a = (Math.floor((t - T0(9)) / 2.4) * 0.9) % 1;
        const from = V(-12, PB + 1.5, 0), to = stadiumAt(A, R - WT / 2, 0.15 * PER + a * 40);
        const toV = V(to.x, PB + nc * CH + 0.6, to.z);
        hp = cyc < 0.3 ? from.clone().lerp(V(from.x, topNow, from.z), ease.inOut(cyc / 0.3))
          : cyc < 0.7 ? V(from.x, topNow, from.z).lerp(V(toV.x, topNow, toV.z), ease.inOut((cyc - 0.3) / 0.4))
            : V(toV.x, topNow, toV.z).lerp(toV, ease.inOut((cyc - 0.7) / 0.3));
      }
      hookBlock.position.copy(hp);
      cr.aim(hp.x, hp.y + 0.55 - PB, hp.z);
    }
    lastStone.visible = inS(t, 13);
    if (lastStone.visible) { lastStone.position.copy(hookBlock.position); hookBlock.visible = false; }
    // parapet has the gap until the last stone lands: show a dark notch
    wallCrew.forEach((p, n) => {
      p.visible = inS(t, 9, 11) || inS(t, 13);
      const q = stadiumAt(A, R - WT / 2, 0.15 * PER + n * 6 + Math.sin(t * 0.8 + n) * 2);
      const y = inS(t, 13) ? PARTOP - PARH - 0.0 + 0.5 - 0.5 + 0 : PB + nc * CH;
      p.position.set(inS(t, 13) ? LS.x - 4 + n * 3.5 : q.x, inS(t, 13) ? TOPY + 0.5 : y, inS(t, 13) ? R - 3 : q.z);
      p.rotation.z = Math.sin(t * 6 + n) * 0.2;
    });
    const fk = prog(t, T0(13) + 2.3, 1.0, ease.out);
    flagPole.visible = flag.visible = t >= T0(13) + 2.2;
    flag.position.set(A + R - 3, PARTOP + 2.5 + fk * 6.4, 0); flag.rotation.y = Math.sin(t * 3) * 0.25;
    flag.children.forEach((c, n) => (c.rotation.y = Math.sin(t * 6 + n) * 0.2));

    // dimension rods
    rod68.visible = inS(t, 10); if (rod68.visible) kit.growRod(rod68, prog(t, T0(10) + 0.4, 1.4, ease.out));
    rod31.visible = inS(t, 10) && t > T0(10) + 1.8; if (rod31.visible) kit.growRod(rod31, prog(t, T0(10) + 1.8, 1.2, ease.out));
    rod20.visible = inS(t, 11) && t > T0(11) + 1.6; if (rod20.visible) kit.growRod(rod20, prog(t, T0(11) + 1.6, 1.2, ease.out));
    // cutaway (S11)
    const cutOn = inS(t, 11);
    cutPlane.constant = cutOn ? R - 1.0 : 1e5;
    ports.forEach(p => { if (cutOn && p.m.position.z > R - 1.6) p.m.visible = false; });
    floors.forEach(f => (f.visible = cutOn)); wallCore.visible = false; inside.visible = cutOn;
    soldiers.forEach(s => { const x = ((s.s0 + s.v * (t - T0(11)) * 1.4) % 34 + 34) % 34 - 17; s.p.position.set(x, s.y + Math.abs(Math.sin(t * 7 + s.s0)) * 0.1, R - WT / 2 + s.dz); });

    // decay (S15) and restoration (S16)
    const decayK = t < T0(15) ? 0 : t < T0(16) ? prog(t, T0(15) + 0.2, 2.2, ease.out) : 1 - prog(t, T0(16) + 1.6, 1.4, ease.inOut);
    weeds.forEach((w, i) => { const k = clamp(decayK * 1.6 - (i % 10) * 0.06); w.visible = k > 0.01; w.scale.set(k, k * 0.7, k); });
    cracks.forEach((c, i) => { const k = clamp(decayK * 1.5 - (i % 8) * 0.07); c.visible = k > 0.01; c.scale.set(1, Math.max(0.01, k), 1); });
    falling.forEach(f => { const dt = t - f.t; f.m.visible = inS(t, 15) && dt > -1.0; if (!f.m.visible) return; const d = Math.max(0, dt); f.m.position.set(f.p.x + f.p.nx * (0.5 + d * 3), PARTOP - 0.5 + 0.0 - 4.9 * d * d, f.p.z + f.p.nz * (0.5 + d * 3)); f.m.rotation.set(d * 3, 0, d * 2); if (f.m.position.y < -1) f.m.visible = false; });
    const scK = inS(t, 16) ? prog(t, T0(16) + 0.1, 1.6, ease.out) : 0;
    scaff.visible = inS(t, 16);
    scaffRods.forEach((r, n) => kit.growRod(r, clamp(scK * 1.3 - (n % 9) * 0.03)));
    planks.forEach((p, n) => (p.visible = scK > (n + 1) / (planks.length + 1)));
    scaffCrew.forEach(c => { c.p.visible = inS(t, 16) && scK > (c.n + 1) / (planks.length + 1); c.p.position.set(-14 + ((c.x0 + 14 + t * 2.2) % 28), c.y + Math.abs(Math.sin(t * 6 + c.x0)) * 0.1, R + 1.2); c.p.rotation.z = Math.sin(t * 7 + c.x0) * 0.2; });

    // cannon balls
    let bi = 0;
    balls.forEach(b => (b.visible = false));
    for (const s of shots) {
      const k = (t - s.t0) / s.dur; if (k < 0 || k > 1 || bi >= balls.length) continue;
      const b = balls[bi++]; b.visible = true; b.scale.setScalar(1.8);
      b.position.copy(s.from).lerp(s.to, k); b.position.y += Math.sin(k * Math.PI) * s.h;
    }
    battery[1].concat(battery[-1]).forEach((g, n) => (g.barrel.position.x = g.barrel.position.x));

    // villager + Gus gag
    villager.visible = true;
    const vOut = inS(t, 12) ? prog(t, T0(12) + 2.6, 0.5, ease.out) : 0;
    villager.position.set(COT.x - 3.3 - vOut * 0.9, 2.5, COT.z + 0.4 + vOut * 0.6);
    villager.rotation.z = inS(t, 12) && t > T0(12) + 3.1 ? Math.sin(t * 9) * 0.12 : 0;
    pop(bubNot, t, T0(12) + 3.0, T0(13)); bubNot.position.set(COT.x - 4.0, 5.3, COT.z + 1.0);
    const gs = gusState(t);
    gus.visible = !!gs;
    if (gs) { gus.position.copy(gs.p); gus.rotation.y = gs.ry; gus.userData.flap(t, gs.flap); }
    gus.scale.setScalar(t >= T0(18) - 0.2 ? 1.4 : 1.3);
    letter.visible = !!gs && inS(t, 12);
    if (letter.visible) {
      if (gs.letter) { const f = V(Math.cos(gs.ry), 0, -Math.sin(gs.ry)); letter.position.copy(gs.p).addScaledVector(f, 1.0).add(V(0, 1.1, 0)); letter.rotation.y = gs.ry; }
      else { const d = prog(t, T0(12) + 2.7, 0.3, ease.in); letter.position.set(COT.x - 4.9, lerp(3.4, 2.55, d), COT.z + 1.7); letter.rotation.y = 0.4; }
    }
    pop(bubNext, t, T0(18) + 0.9, 1e9);
    bubNext.position.set(GUSF.x + 1.9, GUSF.y + 0.9, GUSF.z + 0.6);

    // HUD
    showHud(lblSea, t, 0.4, T0(1));
    showHud(lblGap, t, T0(1) + 0.6, T0(2));
    showHud(lblDump, t, T0(2) + 0.4, T0(3));
    showHud(lblSink, t, T0(3) + 1.0, T0(4));
    showHud(lbl1809, t, T0(4) + 2.4, T0(5));
    showHud(lbl75, t, T0(5) + 0.4, T0(6)); showHud(lblGone, t, T0(5) + 1.8, T0(6));
    showHud(lblTake2, t, T0(6) + 0.4, T0(7));
    showHud(lblPlat, t, T0(7) + 0.6, T0(8)); showHud(lblSpread, t, T0(7) + 3.1, T0(8));
    showHud(lbl1848, t, T0(8) + 2.6, T0(9));
    showHud(lblLime, t, T0(9) + 0.8, T0(10));
    showHud(lbl68, t, T0(10) + 0.8, T0(11)); showHud(lbl31, t, T0(10) + 2.4, T0(11));
    showHud(lbl250, t, T0(11) + 0.8, T0(12)); showHud(lbl20, t, T0(11) + 2.6, T0(12));
    showHud(lblMail, t, T0(12) + 0.3, T0(13));
    showHud(lbl1857, t, T0(13) + 1.9, T0(14));
    showHud(lblRange, t, T0(14) + 0.6, T0(15));
    showHud(lblPrison, t, T0(15) + 0.6, T0(16));
    showHud(lbl1989, t, T0(16) + 0.3, T0(17));
    showHud(title, t, T0(17) + 0.5, T0(18)); showHud(sub, t, T0(17) + 1.1, T0(18));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.16, drift: 0.4 }));
  // S0: fast low skim over the swell, a warship crosses, toward the bare sandbank
  dir.follow(0, (t, u) => { const x = lerp(235, 30, u), h = x > 92 ? 12.5 : lerp(12.5, 4, clamp((92 - x) / 30)); return { pos: [x, h + Math.sin(t * 1.6) * 0.3, lerp(26, 18, u)], look: [x - 40, lerp(1, -0.5, u), lerp(4, 2, u)] }; });
  // S1: high over the gap between the islands
  dir.follow(T0(1), (t, u) => ({ pos: [lerp(-128, 30, u), lerp(14, 32, u), lerp(32, 72, u)], look: [lerp(-82, 20, u), 2, lerp(0, -5, u)] }));
  // S2–S3: rocks flying off the barges, then the pile sinks
  dir.add({ t0: T0(2), from: { pos: [48, 13, 4], look: [0, 0, 0] }, to: { pos: [34, 8, 14], look: [0, 0, 2] }, drift: 0.5, push: 0.1, ease: ease.linear });
  dir.add({ t0: T0(3), from: { pos: [-44, 5, 30], look: [-14, -0.5, 6] }, to: { pos: [-20, 3.2, 22], look: [-4, -1, 2] }, drift: 0.6, push: 0.12 });
  // S4: storm
  dir.add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 40, radius2: 30, height: 7, height2: 12, a0: 0.9, a1: -0.8, lookY: 0 }, push: 0, drift: 0 });
  // S5: cutaway diorama
  dir.add({ t0: T0(5), from: { pos: [DIO.x - 40, DIO.y + 1, DIO.z + 52], look: [DIO.x - 10, DIO.y - 7, DIO.z + 20] }, to: { pos: [DIO.x + 18, DIO.y - 2, DIO.z + 40], look: [DIO.x + 10, DIO.y - 7, DIO.z + 20] }, drift: 0.15, push: 0.05, ease: ease.linear });
  // S6: crews row in, the oval is staked out
  dir.add({ t0: T0(6), from: { pos: [-70, 7, 44], look: [-36, 0, 24] }, to: { pos: [-38, 14, 52], look: [-10, 0, 10] }, drift: 0.4, push: 0.1 });
  // S7–S8: platform layers drop in, then the tide time-lapse
  dir.add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 62, radius2: 48, height: 16, height2: 22, a0: 0.6, a1: -0.9, lookY: 0 }, push: 0, drift: 0 });
  dir.add({ t0: T0(8), from: { pos: [48, 4, 30], look: [20, 0.5, 10] }, to: { pos: [26, 5, 34], look: [0, 0, 12] }, drift: 0.5, push: 0.1 });
  // S9: limestone barge + crane, courses rising
  dir.add({ t0: T0(9), from: { pos: [62, 7, 46], look: [30, 5, 8] }, to: { pos: [34, 16, 50], look: [8, 7, 6] }, drift: 0.4, push: 0.1 });
  // S10: top-down orbit with dimensions
  dir.add({ t0: T0(10), orbit: { center: [0, 0, 0], radius: 34, radius2: 26, height: 82, height2: 70, a0: 0.3, a1: -0.7, lookY: 6 }, fov: 58, push: 0, drift: 0 });
  // S11: cutaway, interior floors
  dir.add({ t0: T0(11), from: { pos: [22, 13, 46], look: [6, 10, 12] }, to: { pos: [-8, 11, 38], look: [-4, 10, 12] }, drift: 0.2, push: 0.08 });
  // S12: follow Gus with the letter to the cottage
  dir.follow(T0(12), (t, u) => { const g = gusState(t); const p = g ? g.p : V(COT.x, 3, COT.z); const k = ease.inOut(clamp((t - T0(12)) / 2.8)); return { pos: [p.x - lerp(8, 3.5, k), p.y + lerp(3, 2.4, k), p.z + lerp(9, 10, k)], look: [p.x + lerp(3, 1.2, k), p.y + lerp(0.5, 1.6, k), p.z - lerp(0, 1.2, k)] }; });
  // S13: last stone + flag
  dir.add({ t0: T0(13), from: { pos: [LS.x + 16, PARTOP + 8, LS.z + 16], look: [LS.x, PARTOP, LS.z] }, to: { pos: [LS.x + 8, PARTOP + 4, LS.z + 9], look: [LS.x + 2, PARTOP + 1, LS.z] }, drift: 0.5, push: 0.08 });
  // S14: long shots meet over the fort
  dir.follow(T0(14), (t, u) => ({ pos: [lerp(128, -10, u), lerp(14, 36, u), lerp(-34, -78, u)], look: [lerp(82, -5, u), 6, lerp(0, 4, u)] }));
  // S15–S16: decay, then scaffolds
  dir.add({ t0: T0(15), from: { pos: [-38, 9, 42], look: [-6, 10, 10] }, to: { pos: [-20, 12, 36], look: [0, 11, 12] }, drift: 0.4, push: 0.1 });
  dir.add({ t0: T0(16), from: { pos: [24, 6, 46], look: [2, 10, R] }, to: { pos: [-6, 12, 40], look: [-2, 12, R] }, drift: 0.3, push: 0.1 });
  // S17: golden-hour hero orbit
  dir.add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 92, radius2: 72, height: 16, height2: 22, a0: 1.1, a1: 0.2, lookY: 12 }, push: 0, drift: 0 });
  // S18: Gus lands on the parapet, camera moves in alongside
  dir.add({ t0: T0(18), from: { pos: [GUSF.x + 5.5, GUSF.y + 3.6, GUSF.z + 9.5], look: [GUSF.x - 0.6, GUSF.y + 3.2, GUSF.z] }, to: { pos: [GUSF.x + 3.2, GUSF.y + 3.0, GUSF.z + 7.6], look: [GUSF.x + 0.1, GUSF.y + 2.85, GUSF.z] }, drift: 0.25, push: 0.04 });

  // HUD placement + caption-band guard for bubbles (after the camera is set)
  const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const applyBase = dir.apply.bind(dir);
  dir.apply = t => {
    const i = applyBase(t);
    camera.updateMatrixWorld(); camera.getWorldDirection(_f);
    _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1);
    for (const { o, fx, fy, frac } of HUD) {
      if (!o.visible) continue;
      const d = 6, half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      o.position.copy(camera.position).addScaledVector(_f, d).addScaledVector(_r, fx * half).addScaledVector(_u, fy * half);
      const bs = o.userData.baseScale, want = frac * 2 * half * o.userData.k;
      o.scale.set(want * bs.x / bs.y, want, 1);
    }
    [bubGone, bubNot, bubNext].forEach(b => { if (b.visible) bandGuard(camera, b); });
    return i;
  };

  // punch-zooms on punchlines and numbers
  const W = words || [];
  const at = (re, a) => (W.find(w => w.s >= a - 0.05 && re.test(w.w)) || {}).s;
  dir.punch([T0(3), T0(6), T0(8), at(/^1809/, T0(4)), at(/^75/, T0(5)), at(/^1848/, T0(8)), at(/^68/, T0(10)), at(/^31/, T0(10)), at(/^250/, T0(11)), at(/^20/, T0(11) + 1), at(/^1857/, T0(13)), at(/^1989/, T0(16)), T0(17) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.4, T0(1) + 0.6, T0(2) + 0.4, T0(3) + 1.0, T0(3) + 1.6, T0(4) + 2.4, T0(5) + 0.4, T0(5) + 1.8, T0(6) + 0.4, T0(7) + 0.6, T0(7) + 3.1, T0(8) + 2.6, T0(9) + 0.8, T0(10) + 0.8, T0(10) + 2.4, T0(11) + 0.8, T0(11) + 2.6, T0(12) + 0.3, T0(12) + 3.0, T0(13) + 1.9, T0(14) + 0.6, T0(15) + 0.6, T0(16) + 0.3, T0(17) + 0.5, T0(18) + 0.9].forEach(t => sfx.push({ t, type: 'pop' }));
  [0, 1, 2, 3].forEach(j => sfx.push({ t: T0(7) + 0.1 + j * 0.75 + 0.6, type: 'thud' }));
  sfx.push({ t: T0(13) + 2.3, type: 'ding' }, { t: T0(12) + 2.8, type: 'thud' });
  shots.forEach(s => sfx.push({ t: s.t0, type: 'thud' }));

  // framing checks: key close shots must not be blocked
  scene.updateMatrixWorld(true);
  const occ = []; [cottage, aix].forEach(g => g.traverse(o => { if (o.isMesh) occ.push(o); }));
  const fg = V(GUSF.x, GUSF.y + 0.6, GUSF.z);
  if (!kit.isClear(courses.concat([parapet, cornice]), [GUSF.x + 3.2, GUSF.y + 3.0, GUSF.z + 7.6], [fg.x, fg.y, fg.z], 0.5)) console.error('fort-boyard: final Gus shot blocked');
  if (!kit.isClear(occ, [COT.x - 10, 5, COT.z + 9], [COT.x - 4.6, 3, COT.z + 1.2], 0.5)) console.error('fort-boyard: cottage shot blocked');

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`fort-boyard: ${rocks.length} rocks, ${ports.length} ports, end ${timing.duration.toFixed(1)} s`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
