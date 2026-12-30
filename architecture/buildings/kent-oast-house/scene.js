// Kent oast house: a kiln for drying a soggy crop fast. Hop-garden hook, ~80% water heap, naive barn floor (too slow),
// brick kiln + furnace, slatted floor + horsehair cloth + 30 cm of hops, hot air rising, gentle heat (<70 C), cone roof as a
// chimney, rain in the open top -> white cowl, vane turns it downwind and helps draw, ~10 hours, cooling floor in the
// stowage barn, pressed into a pocket (~2 m), Gus's cone angel in the cooling heap, round kilns c.1800, back to square,
// homes today, golden reveal of a farm cluster, Gus on a yard wall. One block per script sentence (T0(i) = sentence start).
import { canvasTex, rnd, speckTex, instYXZ, withFollow, placeHud, headPivot, brickTex, tileTex, boardTex, boxUV } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  renderer.localClippingEnabled = true;

  const SN = { hook: 0, water: 1, naive: 2, slow: 3, kiln: 4, floor: 5, hot: 6, gentle: 7, twist: 8, cowl: 9, vane: 10, hours: 11, pocket: 12, gag1: 13, gag2: 14, round: 15, square: 16, homes: 17, reveal: 18, follow: 19 };

  // ---------------- constants (metres) ----------------
  const KR = 2.5, KH = 5.6, DF = 3.0, RR = 2.75, RA = 10.2, TOPR = 0.42;   // kiln radius, wall height, drying floor, roof base radius, apex, top hole
  const CF = 3.0, EAVE = 5.2, RIDGE = 7.6, BX0 = 2.3, BX1 = 15.0, BZ = 3.4; // stowage barn
  const HEAP = { x0: 6.0, x1: 13.6, z0: -1.0, z1: 3.0, h: 0.35 };
  const PK = V3(4.7, CF, 1.3);                                            // pocket hole
  const NB = V3(-26, 0, -8);                                              // naive open barn
  const CART0 = V3(0, 0, 9.6);
  const ROWZ = -60, ROWX = [-30, -21, -12, -3];
  const GS = 0.4, GS2 = 0.5;
  const WALL = { x0: -6, x1: 10, z: -24, h: 1.0, d: 0.5 };
  const GEND = V3(1, WALL.h + 0.08, WALL.z);
  const GG = V3(9.4, CF + HEAP.h, 0.4);                                   // Gus's angel spot
  const occB = [];                                                        // camera no-go boxes [x0,y0,z0,x1,y1,z1, visFn?]

  // ---------------- clipping planes ----------------
  const planeK = new THREE.Plane(V3(0, 0, 1), 1e4);    // kiln cutaway: keep z >= 0
  const planeY = new THREE.Plane(V3(0, -1, 0), 1e4);   // kiln rising: keep y <= h
  const planeB = new THREE.Plane(V3(0, 0, 1), 1e4);    // barn cutaway: keep z >= -1
  const KC = [planeK, planeY], BC = [planeB];

  // ---------------- materials ----------------
  const tex = (t, rx, ry) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(rx, ry); return c; };
  const brickT = brickTex(4, 0.55), tileT = tileTex(5), boardT = boardTex();
  const BRICK = 0xc98a6c, TILE = 0xb8735a, WHITE = 0xf4f1ea;
  const kWallMat = new THREE.MeshStandardMaterial({ map: tex(brickT, 8, 3.5), color: BRICK, roughness: 0.95, side: THREE.DoubleSide, clippingPlanes: KC });
  const kRoofMat = new THREE.MeshStandardMaterial({ map: tex(tileT, 10, 4), color: TILE, roughness: 0.9, side: THREE.DoubleSide, clippingPlanes: KC });
  const kWallMatX = new THREE.MeshStandardMaterial({ map: tex(brickT, 8, 3.5), color: BRICK, roughness: 0.95 });
  const kRoofMatX = new THREE.MeshStandardMaterial({ map: tex(tileT, 10, 4), color: TILE, roughness: 0.9, side: THREE.DoubleSide });
  const cowlMat = new THREE.MeshStandardMaterial({ map: tex(boardT, 1, 2), color: WHITE, roughness: 0.8, side: THREE.FrontSide });
  const cowlIn = new THREE.MeshStandardMaterial({ color: 0x6a6660, roughness: 1, side: THREE.BackSide });
  const bBrick = new THREE.MeshStandardMaterial({ map: brickT, color: BRICK, roughness: 0.95, clippingPlanes: BC });
  const bBoard = new THREE.MeshStandardMaterial({ map: boardT, color: 0xf0ebe0, roughness: 0.9, clippingPlanes: BC, side: THREE.DoubleSide });
  const bTile = new THREE.MeshStandardMaterial({ map: tex(tileT, 6, 2), color: TILE, roughness: 0.9, clippingPlanes: BC, side: THREE.DoubleSide });
  const bWood = new THREE.MeshStandardMaterial({ map: speckTex(31, '#a07e5c', 600, 0.05, 128), roughness: 0.95, clippingPlanes: BC });
  const hopGreen = 0x8fbf4f, hopDry = 0xd0cc8a;
  const hopsMat = new THREE.MeshStandardMaterial({ map: speckTex(32, '#ffffff', 900, 0.08, 128), color: hopGreen, roughness: 1, clippingPlanes: KC });
  const coneMatK = new THREE.MeshStandardMaterial({ color: hopGreen, roughness: 0.9, flatShading: true, clippingPlanes: KC });
  const heapMat = new THREE.MeshStandardMaterial({ map: speckTex(33, '#ffffff', 900, 0.05, 128), color: 0xe8e4ae, roughness: 1 });

  // ---------------- ground, yard, lane, hills ----------------
  const grassT = speckTex(11, '#93ad68', 1800, 0.05); grassT.repeat.set(500, 500);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ map: grassT, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const yardT = speckTex(12, '#c2b49a', 1200, 0.05); yardT.repeat.set(12, 10);
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(36, 30), new THREE.MeshStandardMaterial({ map: yardT, roughness: 1 }));
  yard.rotation.x = -Math.PI / 2; yard.position.set(5, 0.012, -6); yard.receiveShadow = true; scene.add(yard);
  const laneT = speckTex(13, '#bba98c', 900, 0.05); laneT.repeat.set(20, 1);
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(60, 4), new THREE.MeshStandardMaterial({ map: laneT, roughness: 1 }));
  lane.rotation.x = -Math.PI / 2; lane.position.set(-12, 0.01, -8); lane.receiveShadow = true; scene.add(lane);
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x86a06a, roughness: 1, flatShading: true });
  const hillMat2 = new THREE.MeshStandardMaterial({ color: 0x7a9663, roughness: 1, flatShading: true });
  const rH = rng(91);
  for (let n = 0; n < 18; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), n % 3 ? hillMat : hillMat2); m.scale.set(220 + rH() * 220, 30 + rH() * 45, 150 + rH() * 100); const a = n / 18 * Math.PI * 2; m.position.set(Math.cos(a) * (620 + rH() * 200), -10, Math.sin(a) * (620 + rH() * 200)); scene.add(m); }
  // hedgerow trees
  const rTr = rng(5);
  for (let n = 0; n < 46; n++) { const a = rTr() * Math.PI * 2, r = 95 + rTr() * 80; kit.tree(scene, [Math.cos(a) * r, 0, Math.sin(a) * r + 20], 2.2 + rTr() * 1.5); }
  for (const [x, z, s] of [[-40, -27, 2.4], [20, -16, 2.6], [24, -4, 2.2], [-12, 4, 2.0], [-38, -16, 2.5], [-18, -30, 2.3]]) { kit.tree(scene, [x, 0, z], s); occB.push([x - 1.6, -1, z - 1.6, x + 1.6, 6 * s, z + 1.6]); }

  // ---------------- hop garden (poles, wires, bines with cones) ----------------
  const HG = { z0: 14, z1: 72 };
  const rowsX = []; for (let k = -17; k <= 16; k++) rowsX.push(1.2 + 2.4 * k);
  const poleL = [], wireL = [], bineL = [], hopL = [];
  const rG = rng(23);
  rowsX.forEach((x, ri) => {
    for (let z = HG.z0; z <= HG.z1; z += 8) poleL.push({ p: [x, 2.85, z], s: [0.14, 5.7, 0.14], c: 0x8a7458 });
    wireL.push({ p: [x, 5.6, (HG.z0 + HG.z1) / 2], s: [0.03, 0.03, HG.z1 - HG.z0], c: 0x555555 });
    for (let z = HG.z0 + 0.8; z < HG.z1; z += 1.6) {
      const lean = ((Math.round(z / 1.6) % 2) ? 1 : -1) * 0.12, h = 5.0 + rG() * 0.4;
      bineL.push({ p: [x, 0.15 + h / 2, z], s: [0.34 + rG() * 0.08, h, 0.34 + rG() * 0.08], rx: lean, ry: rG() * 3, c: rG() > 0.5 ? 0x6f9e45 : 0x7aa84d });
      for (let k = 0; k < 4; k++) { const y = 1.4 + k * 0.95 + rG() * 0.4; hopL.push({ p: [x + (rG() - 0.5) * 0.4, y, z + lean * (y - 2.6) + (rG() - 0.5) * 0.4], s: [0.13, 0.2, 0.13], ry: rG() * 3, c: rG() > 0.5 ? 0xb5dc7a : 0xa8d06a }); }
    }
  });
  instYXZ(scene, new THREE.MeshStandardMaterial({ roughness: 1 }), poleL, true, new THREE.CylinderGeometry(0.5, 0.5, 1, 6));
  instYXZ(scene, new THREE.MeshStandardMaterial({ roughness: 1 }), wireL, false);
  instYXZ(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), bineL, true, new THREE.CylinderGeometry(0.45, 0.5, 1, 6));
  instYXZ(scene, new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), hopL, false, new THREE.OctahedronGeometry(0.6, 0));
  occB.push([-42, -1, HG.z0 - 0.6, 42, 6.2, HG.z1 + 0.6, null, 'garden', p => rowsX.some(x => Math.abs(p.x - x) < 0.7)]);
  // pickers in the alleys (not the hook alley x=0)
  const pickers = [];
  for (let n = 0; n < 14; n++) { const x = [-4.8, -2.4, 2.4, 4.8, -7.2, 7.2][n % 6], z = HG.z0 + 4 + ((n * 13.7) % 50); const p = kit.person(scene, [x, 0, z]); p.children[0].material = kit.mat([0x4f6f8f, 0x8a5a4a, 0x6f8a5a, 0x7a6a4a, 0x5a5a6a][n % 5]); const bin = kit.box(scene, [0.8, 0.6, 0.5], 0x9a7a52, [x + 0.6, 0, z + 0.3]); pickers.push({ p, ph: n }); }

  // ---------------- carts and horses ----------------
  const carts = [];
  const coneGeo = new THREE.OctahedronGeometry(0.6, 0);
  const makeCart = (heapCol = hopGreen) => {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [2.6, 0.12, 1.6], 0x8a6a48, [0, 0.75, 0]);
    for (const s of [-1, 1]) kit.box(g, [2.6, 0.45, 0.08], 0x7a5c3e, [0, 0.87, s * 0.78]);
    kit.box(g, [0.08, 0.45, 1.6], 0x7a5c3e, [-1.28, 0.87, 0]); kit.box(g, [0.08, 0.45, 1.6], 0x7a5c3e, [1.28, 0.87, 0]);
    const wheels = [];
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.1, 12), kit.mat(0x5a4632)); w.rotation.x = Math.PI / 2; w.position.set(0, 0.55, s * 0.9); g.add(w); wheels.push(w); }
    for (const s of [-1, 1]) kit.box(g, [1.8, 0.08, 0.08], 0x7a5c3e, [2.1, 0.7, s * 0.45]);
    const heapM = new THREE.MeshStandardMaterial({ map: speckTex(34, '#ffffff', 700, 0.08, 128), color: heapCol, roughness: 1 });
    const heap = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), heapM); heap.scale.set(1.25, 0.75, 0.75); heap.position.y = 0.95; heap.castShadow = true; g.add(heap);
    const cl = []; const rc = rng(41 + carts.length);
    for (let n = 0; n < 70; n++) { const a = rc() * Math.PI * 2, r = Math.sqrt(rc()) * 0.95, y = 0.95 + 0.75 * Math.sqrt(Math.max(0, 1 - r * r)); cl.push({ p: [Math.cos(a) * r * 1.25, y, Math.sin(a) * r * 0.75], s: [0.13, 0.2, 0.13], ry: rc() * 3, c: rc() > 0.5 ? 0xa8d06a : 0x8fbf4f }); }
    const cones = instYXZ(g, new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), cl, false, coneGeo);
    // horse
    const horse = new THREE.Group(); horse.position.set(3.4, 0, 0); g.add(horse);
    const hc = 0x7a5238;
    kit.box(horse, [1.7, 0.75, 0.6], hc, [0, 1.05, 0]);
    const legs = [];
    for (const [dx, dz] of [[0.6, 0.2], [0.6, -0.2], [-0.6, 0.2], [-0.6, -0.2]]) { const l = new THREE.Group(); l.position.set(dx, 1.05, dz); horse.add(l); kit.box(l, [0.16, 1.05, 0.16], hc, [0, -1.05, 0]); legs.push(l); }
    const hd = new THREE.Group(); hd.position.set(0.85, 1.35, 0); horse.add(hd); const nk = kit.box(hd, [0.3, 0.75, 0.3], hc, [0.15, 0, 0]); nk.rotation.z = -0.5; kit.box(hd, [0.6, 0.3, 0.3], hc, [0.55, 0.55, 0]);
    const o = { g, heap, heapM, cones, legs, wheels, hd }; carts.push(o); return o;
  };
  const cart0 = makeCart(); cart0.g.position.copy(CART0); cart0.g.rotation.y = Math.PI;       // horse toward -x
  const cartA = makeCart(), cartB = makeCart();
  // water gauge for S1
  const gauge = new THREE.Group(); gauge.position.set(1.9, 0, 9.0); scene.add(gauge);
  kit.box(gauge, [0.7, 0.15, 0.7], 0x5a5a5a, [0, 0, 0]);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 2.2, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false })); tube.position.y = 1.25; gauge.add(tube);
  const fillG = new THREE.CylinderGeometry(0.22, 0.22, 2.2, 20); fillG.translate(0, 1.1, 0);
  const fill = new THREE.Mesh(fillG, new THREE.MeshStandardMaterial({ color: 0x3f9ee8, roughness: 0.3, emissive: 0x1a4f80, emissiveIntensity: 0.4 })); fill.position.y = 0.15; gauge.add(fill);
  const mark = kit.box(gauge, [0.7, 0.05, 0.08], 0xff5a3a, [0, 0.15 + 2.2 * 0.8, 0.0]);
  for (let k = 1; k < 10; k++) kit.box(gauge, [0.18, 0.025, 0.04], 0x333333, [-0.3, 0.15 + 0.22 * k, 0.15]);

  // ---------------- naive open barn (S2-S3) ----------------
  const naive = new THREE.Group(); naive.position.copy(NB); scene.add(naive);
  const NBW = 12, NBD = 7, NBH = 3.6;
  for (const sx of [-1, -0.33, 0.33, 1]) for (const sz of [-1, 1]) kit.box(naive, [0.25, NBH, 0.25], 0x6e5a44, [sx * NBW / 2, 0, sz * NBD / 2]);
  for (const s of [-1, 1]) { const sl = kit.box(naive, [NBW + 1, 0.12, NBD / 2 / Math.cos(0.42) + 0.7], null, [0, 0, 0], { material: new THREE.MeshStandardMaterial({ map: tex(tileT, 6, 2), color: 0x9c8a78, roughness: 0.9, side: THREE.DoubleSide }) }); sl.position.set(0, NBH + 0.75, s * NBD / 4); sl.rotation.x = s * 0.42; }
  const nFloor = kit.box(naive, [NBW, 0.06, NBD], 0xb39d7a, [0, 0, 0]);
  const NCN = 520, nCones = [];
  const rN = rng(77);
  for (let n = 0; n < NCN; n++) nCones.push({ to: [(rN() - 0.5) * (NBW - 1), 0.1, (rN() - 0.5) * (NBD - 1)], from: [(rN() - 0.5) * 1.4, 0.3 + rN() * 1.2, (rN() - 0.5) * 1.0], ry: rN() * 3, d: rN() });
  const nConeMat = new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true, color: 0xffffff });
  const nConeIM = new THREE.InstancedMesh(coneGeo, nConeMat, NCN); nConeIM.castShadow = true; nConeIM.frustumCulled = false; naive.add(nConeIM);
  for (let n = 0; n < NCN; n++) nConeIM.setColorAt(n, new THREE.Color(n % 2 ? 0xa8d06a : 0x8fbf4f));
  occB.push([NB.x - NBW / 2 - 0.6, -1, NB.z - NBD / 2 - 0.6, NB.x + NBW / 2 + 0.6, NBH + 2.2, NB.z + NBD / 2 + 0.6, () => naive.visible]);
  // clock (S3, S11)
  const clock = new THREE.Group(); scene.add(clock);
  { const f = new THREE.Mesh(new THREE.CircleGeometry(1.1, 40), new THREE.MeshBasicMaterial({ color: 0xfffbf0 })); clock.add(f);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.1, 8, 40), new THREE.MeshBasicMaterial({ color: 0x333333 })); clock.add(rim);
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; const tk = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.02), new THREE.MeshBasicMaterial({ color: 0x333333 })); tk.position.set(Math.sin(a) * 0.9, Math.cos(a) * 0.9, 0.01); tk.rotation.z = -a; clock.add(tk); } }
  const handH = new THREE.Group(), handM = new THREE.Group(); clock.add(handH, handM);
  { const a = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 0.03), new THREE.MeshBasicMaterial({ color: 0x222222 })); a.position.set(0, 0.25, 0.03); handH.add(a);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 0.03), new THREE.MeshBasicMaterial({ color: 0xd2452e })); b.position.set(0, 0.4, 0.04); handM.add(b); }

  // ---------------- cowl builder (opening faces local +x) ----------------
  const makeCowl = (inMat = cowlIn) => {
    const g = new THREE.Group();
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.52, 0.3, 24), cowlMat); collar.position.y = 0.15; g.add(collar);
    const th0 = 3 * Math.PI / 4, len = 1.5 * Math.PI;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.55, 1.1, 24, 1, true, th0, len), cowlMat); body.position.y = 0.85; g.add(body);
    const bodyIn = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.55, 1.1, 24, 1, true, th0, len), inMat); bodyIn.position.y = 0.85; g.add(bodyIn);
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.55, 24), cowlMat); hood.position.y = 1.67; g.add(hood);
    const vane = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 0.05), cowlMat); vane.position.set(1.15, 1.45, 0); g.add(vane);
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.4, 6), kit.mat(0x333333)); fin.position.y = 2.1; g.add(fin);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  };
  // kiln exterior builder for the extra/distant kilns (unclipped); round or square
  const makeKilnX = (parent, x, z, s = 1, square = false, cowlRy = 0) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
    if (square) {
      const w = new THREE.Mesh(boxUV(new THREE.BoxGeometry(2 * KR * 0.9, KH, 2 * KR * 0.9).translate(0, KH / 2, 0), 1.6), kWallMatX); g.add(w);
      const r = new THREE.Mesh(new THREE.CylinderGeometry(TOPR, RR * 1.25, RA - KH, 4, 1, true), kRoofMatX); r.rotation.y = Math.PI / 4; r.position.y = (KH + RA) / 2; g.add(r);
    } else {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(KR, KR * 1.04, KH, 32).translate(0, KH / 2, 0), kWallMatX); g.add(w);
      const r = new THREE.Mesh(new THREE.CylinderGeometry(TOPR, RR, RA - KH, 32, 1, true), kRoofMatX); r.position.y = (KH + RA) / 2; g.add(r);
    }
    const c = makeCowl(); c.position.y = RA - 0.05; c.rotation.y = cowlRy; g.add(c);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return g;
  };

  // ---------------- the hero kiln (clippable) ----------------
  const hero = new THREE.Group(); scene.add(hero);
  const kWall = new THREE.Mesh(new THREE.CylinderGeometry(KR, KR * 1.04, KH, 48, 1, true).translate(0, KH / 2, 0), kWallMat); kWall.castShadow = kWall.receiveShadow = true; hero.add(kWall);
  const kRim = new THREE.Mesh(new THREE.TorusGeometry(KR + 0.02, 0.09, 6, 48), new THREE.MeshStandardMaterial({ color: 0xa8705a, roughness: 1, clippingPlanes: KC })); kRim.rotation.x = Math.PI / 2; kRim.position.y = KH; hero.add(kRim);
  const roofG = new THREE.Group(); hero.add(roofG);
  const kRoof = new THREE.Mesh(new THREE.CylinderGeometry(TOPR, RR, RA - KH, 48, 1, true), kRoofMat); kRoof.position.y = (KH + RA) / 2; kRoof.castShadow = kRoof.receiveShadow = true; roofG.add(kRoof);
  const cowl = makeCowl(); cowl.position.y = RA - 0.05; cowl.scale.setScalar(1.15); scene.add(cowl);
  // furnace
  const furnace = new THREE.Group(); hero.add(furnace);
  kit.box(furnace, [1.5, 1.0, 1.5], null, [0, 0, 0.35], { material: new THREE.MeshStandardMaterial({ map: tex(brickT, 1, 1), color: 0xa8705a, roughness: 1 }) });
  const fireMat = new THREE.MeshStandardMaterial({ color: 0x4a2e1c, emissive: 0xff6a1e, emissiveIntensity: 1.2, roughness: 1 });
  const fireMouth = kit.box(furnace, [0.7, 0.5, 0.06], null, [0, 0.15, -0.42], { material: fireMat });
  const flames = [];
  for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 6), new THREE.MeshBasicMaterial({ color: k % 2 ? 0xffb040 : 0xff7a20 })); f.position.set(-0.3 + k * 0.2, 1.2, 0.35); furnace.add(f); flames.push(f); }
  const fireLight = new THREE.PointLight(0xff9a4a, 0, 9, 1.4); fireLight.position.set(0, 1.6, 0.4); hero.add(fireLight);
  // drying floor: slats, horsehair cloth, hop layer
  const slatMat = new THREE.MeshStandardMaterial({ color: 0x9a7a58, roughness: 0.95, clippingPlanes: KC });
  const NSL = 21, slats = [];
  for (let k = 0; k < NSL; k++) { const x = -KR + 0.12 + k * (2 * KR - 0.24) / (NSL - 1), L = 2 * Math.sqrt(Math.max(0.05, KR * KR - x * x)) - 0.1; const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, L), slatMat); m.userData.x = x; hero.add(m); slats.push(m); }
  const joists = [];
  for (const z of [-1.2, 0, 1.2]) { const L = 2 * Math.sqrt(KR * KR - z * z); const m = new THREE.Mesh(new THREE.BoxGeometry(L, 0.18, 0.16), slatMat); m.position.set(0, DF - 0.15, z); hero.add(m); joists.push(m); }
  const clothG = new THREE.CylinderGeometry(KR - 0.04, KR - 0.04, 0.03, 48);
  const cloth = new THREE.Mesh(clothG, new THREE.MeshStandardMaterial({ color: 0x5a4a40, roughness: 1, clippingPlanes: [planeK, planeY, new THREE.Plane(V3(-1, 0, 0), 1e4)] })); cloth.position.y = DF + 0.05; hero.add(cloth);
  const clothRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2 * KR - 0.3, 10), new THREE.MeshStandardMaterial({ color: 0x4a3c34, roughness: 1, clippingPlanes: KC })); clothRoll.rotation.x = Math.PI / 2; hero.add(clothRoll);
  const hopsLayerG = new THREE.CylinderGeometry(KR - 0.05, KR - 0.05, 1, 48); hopsLayerG.translate(0, 0.5, 0);
  const hopsLayer = new THREE.Mesh(hopsLayerG, hopsMat); hopsLayer.position.y = DF + 0.07; hero.add(hopsLayer);
  const kConesL = []; { const r = rng(55); for (let n = 0; n < 260; n++) { const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * (KR - 0.2); kConesL.push({ p: [Math.cos(a) * rr, 0, Math.sin(a) * rr], s: [0.13, 0.2, 0.13], ry: r() * 3, c: r() > 0.5 ? 0xa8d06a : 0x8fbf4f }); } }
  const kCones = instYXZ(hero, coneMatK, kConesL, false, coneGeo);
  // thermometer (S7)
  const thermo = new THREE.Group(); thermo.position.set(-1.45, DF + 0.05, 0.35); hero.add(thermo);
  { kit.box(thermo, [0.36, 1.9, 0.08], 0xf6f3ea, [0, 0, 0]); const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })); tb.position.set(0, 1.0, -0.06); thermo.add(tb);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), kit.mat(0xe0402a)); bulb.position.set(0, 0.22, -0.06); thermo.add(bulb);
    kit.box(thermo, [0.34, 0.04, 0.03], 0xd02a1a, [0, 0.25 + 1.5 * 0.82, -0.06]); }
  const tFillG = new THREE.CylinderGeometry(0.045, 0.045, 1.5, 8); tFillG.translate(0, 0.75, 0);
  const tFill = new THREE.Mesh(tFillG, new THREE.MeshStandardMaterial({ color: 0xe0402a, emissive: 0x801010, emissiveIntensity: 0.4 })); tFill.position.set(0, 0.25, -0.07); thermo.add(tFill);
  // homes (S17+): windows on the wall, a wooden floor, sofa, lamp, a resident
  const winMat = new THREE.MeshStandardMaterial({ color: 0xffe3a0, emissive: 0xffc060, emissiveIntensity: 0.6, roughness: 0.4, clippingPlanes: KC });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.8, clippingPlanes: KC });
  const windows = [];
  for (const [a, y] of [[-0.85, DF + 1.1], [0.0, DF + 1.25], [0.85, DF + 1.1], [0.5, 1.2], [-0.5, 1.2], [Math.PI - 0.55, DF + 1.1], [Math.PI + 0.55, DF + 1.1], [Math.PI, 1.2]]) {
    const g = new THREE.Group(); g.position.set(KR * Math.sin(a), y, KR * Math.cos(a)); g.rotation.y = a; hero.add(g);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.15, 0.2), frameMat); g.add(fr);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.96, 0.24), winMat); g.add(pane);
    windows.push(g);
  }
  const home = new THREE.Group(); hero.add(home);
  const homeMat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, clippingPlanes: KC });
  const hFloor = new THREE.Mesh(new THREE.CylinderGeometry(KR - 0.03, KR - 0.03, 0.12, 48), homeMat(0xb88a5c)); hFloor.position.y = DF + 0.02; home.add(hFloor);
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.02, 32), homeMat(0x7f9cb8)); rug.position.set(0, DF + 0.09, 0.4); home.add(rug);
  const sofa = new THREE.Group(); sofa.position.set(0, DF + 0.08, 1.4); home.add(sofa);
  { const sm = homeMat(0xd27a4f); const a = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.45, 0.8), sm); a.position.y = 0.22; sofa.add(a); const b = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.6, 0.22), sm); b.position.set(0, 0.6, 0.32); sofa.add(b); for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.6, 0.8), sm); c.position.set(s * 0.95, 0.3, 0); sofa.add(c); } }
  const lamp = new THREE.Group(); lamp.position.set(1.45, DF + 0.08, 0.9); home.add(lamp);
  { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), homeMat(0x333333)); p.position.y = 0.75; lamp.add(p); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.35, 12), new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffd080, emissiveIntensity: 0.8, clippingPlanes: KC })); sh.position.y = 1.55; lamp.add(sh); }
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.7, 0.35), homeMat(0x8a6a4a)); shelf.position.set(-1.2, DF + 0.9, 1.75); shelf.rotation.y = 0.6; home.add(shelf);
  const books = []; for (let k = 0; k < 9; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.32, 0.25), homeMat([0xd0453a, 0x3a78c0, 0xf2c14e, 0x4aa06a][k % 4])); b.position.set(-1.62 + (k % 5) * 0.14 + 0.1, DF + 0.65 + Math.floor(k / 5) * 0.55, 1.5); b.rotation.y = 0.6; home.add(b); books.push(b); }
  const resident = kit.person(home, [0.3, DF + 0.08, 1.15], 0.95); resident.children[0].material = homeMat(0x4f6f8f); resident.children[1].material = homeMat(0x2a2a2a); resident.rotation.y = Math.PI;
  const plant = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0), homeMat(0x5a9a4a)); plant.position.set(-1.7, DF + 0.45, -0.2); home.add(plant);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.3, 10), homeMat(0xc07050)); pot.position.set(-1.7, DF + 0.22, -0.2); home.add(pot);

  // ---------------- stowage barn (cooling floor, pocket press) ----------------
  const barn = new THREE.Group(); scene.add(barn);
  const BL = BX1 - BX0, BXC = (BX0 + BX1) / 2;
  const wallBox = (mat, w, h, d, x, y, z) => { const m = new THREE.Mesh(boxUV(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), 1.8, [x, y, z]), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; barn.add(m); return m; };
  for (const s of [-1, 1]) { wallBox(bBrick, BL, CF, 0.3, BXC, 0, s * BZ); wallBox(bBoard, BL, EAVE - CF, 0.25, BXC, CF, s * BZ); }
  wallBox(bBrick, 0.3, CF, 2 * BZ, BX1, 0, 0); wallBox(bBoard, 0.3, EAVE - CF, 2 * BZ, BX1, CF, 0);
  wallBox(bBrick, 0.3, CF, 2 * BZ, BX0, 0, 0); wallBox(bBoard, 0.3, EAVE - CF, BZ - 0.8, BX0, CF, (BZ + 0.8) / 2);
  { const sl = Math.hypot(BZ + 0.4, RIDGE - EAVE), ang = Math.atan2(RIDGE - EAVE, BZ + 0.4);
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(BL + 0.6, 0.14, sl + 0.2), bTile); m.position.set(BXC, (EAVE + RIDGE) / 2, s * (BZ + 0.4) / 2); m.rotation.x = s * ang; m.castShadow = m.receiveShadow = true; barn.add(m); }
    const sh = new THREE.Shape(); sh.moveTo(-BZ, 0); sh.lineTo(BZ, 0); sh.lineTo(0, RIDGE - EAVE - 0.1); sh.lineTo(-BZ, 0);
    for (const x of [BX0, BX1]) { const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), bBoard); m.rotation.y = Math.PI / 2; m.position.set(x, EAVE, 0); barn.add(m); } }
  // front details: loading door upstairs, cart door downstairs
  wallBox(new THREE.MeshStandardMaterial({ color: 0x6a5a4a, roughness: 1, clippingPlanes: BC }), 1.6, 1.6, 0.1, 9.5, CF + 0.3, -BZ - 0.16);
  wallBox(new THREE.MeshStandardMaterial({ color: 0x5a4a3a, roughness: 1, clippingPlanes: BC }), 2.4, 2.4, 0.1, 12, 0, -BZ - 0.16);
  const coolFloor = wallBox(bWood, BL, 0.2, 2 * BZ, BXC, CF - 0.2, 0);
  const holeM = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ color: 0x1a1612 })); holeM.rotation.x = -Math.PI / 2; holeM.position.set(PK.x, CF + 0.01, PK.z); barn.add(holeM);
  const heapG = new THREE.Group(); barn.add(heapG);
  const heap = new THREE.Mesh(boxUV(new THREE.BoxGeometry(HEAP.x1 - HEAP.x0, HEAP.h, HEAP.z1 - HEAP.z0).translate(0, HEAP.h / 2, 0), 1.2), heapMat); heap.position.set((HEAP.x0 + HEAP.x1) / 2, CF, (HEAP.z0 + HEAP.z1) / 2); heap.receiveShadow = true; heapG.add(heap);
  const hcL = []; { const r = rng(61); for (let n = 0; n < 900; n++) { const x = HEAP.x0 + 0.1 + r() * (HEAP.x1 - HEAP.x0 - 0.2), z = HEAP.z0 + 0.1 + r() * (HEAP.z1 - HEAP.z0 - 0.2); if (Math.abs(x - GG.x) < 1.0 && Math.abs(z - GG.z) < 0.9) continue; hcL.push({ p: [x, CF + HEAP.h, z], s: [0.12, 0.18, 0.12], ry: r() * 3, c: r() > 0.5 ? 0xd8d49a : 0xc4c07e }); } }
  instYXZ(heapG, new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), hcL, false, coneGeo);
  // pocket (sack) hanging through the hole + press
  const sackG = new THREE.CylinderGeometry(0.34, 0.3, 2.0, 18); sackG.translate(0, -1.0, 0);
  const sack = new THREE.Mesh(sackG, new THREE.MeshStandardMaterial({ map: speckTex(35, '#d6c49a', 500, 0.06, 128), roughness: 1, clippingPlanes: BC })); sack.position.set(PK.x, CF - 0.05, PK.z); sack.castShadow = true; barn.add(sack);
  const press = new THREE.Group(); press.position.set(PK.x, CF, PK.z); barn.add(press);
  for (const s of [-1, 1]) kit.box(press, [0.14, 2.2, 0.14], 0x6e5a44, [s * 0.65, 0, 0]);
  kit.box(press, [1.5, 0.18, 0.2], 0x6e5a44, [0, 2.2, 0]);
  const plunger = new THREE.Group(); press.add(plunger);
  kit.box(plunger, [0.08, 1.6, 0.08], 0x555555, [0, 0, 0]); kit.box(plunger, [0.5, 0.08, 0.5], 0x555555, [0, 0, 0]);
  const worker = kit.person(barn, [3.6, CF, -0.3]); worker.children[0].material = kit.mat(0x5a6a4a);
  const shovel = new THREE.Group(); shovel.position.set(0.25, 0.9, 0); worker.add(shovel);
  { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 6), kit.mat(0x8a6a48)); h.rotation.z = 1.1; h.position.set(0.45, -0.25, 0); shovel.add(h); kit.box(shovel, [0.3, 0.04, 0.3], 0x888888, [1.0, -0.55, 0]); }
  // two more kilns along the barn (reveal) + a cart in the yard
  const extras = new THREE.Group(); scene.add(extras);
  makeKilnX(extras, 6.8, BZ + KR - 0.3, 1, false, 0.6); makeKilnX(extras, 12.3, BZ + KR - 0.3, 1, false, 0.6);
  occB.push([4, -1, BZ - 0.1, 15.2, RA + 2, BZ + 2 * KR, () => extras.visible]);
  // distant farms with oasts (reveal / ending backdrop)
  const far = new THREE.Group(); scene.add(far);
  for (const [x, z, n, s, sq] of [[-34, 92, 3, 1, false], [-6, 120, 2, 1.1, false], [26, 96, 2, 1, true], [50, 130, 3, 1, false], [-62, 128, 2, 1, true], [72, 88, 1, 1, false], [-80, 80, 2, 1, false]]) {
    for (let k = 0; k < n; k++) makeKilnX(far, x + k * 5.6 * s, z, s, sq, 0.6);
    const b = kit.box(far, [n * 5.6 + 6, 4.6, 6], 0xece6da, [x + (n - 1) * 2.8 * s + 4, 0, z - 5.5]);
    const r = kit.box(far, [n * 5.6 + 6.4, 0.3, 6.6], 0xa86a52, [x + (n - 1) * 2.8 * s + 4, 4.6, z - 5.5]);
  }
  // round / square farm row (S15-S16)
  const rowFarm = new THREE.Group(); scene.add(rowFarm);
  const rowK = ROWX.map(x => ({ r: makeKilnX(rowFarm, x, ROWZ, 1, false, 0.6), s: makeKilnX(rowFarm, x, ROWZ, 1, true, 0.6) }));
  { const b = new THREE.Mesh(boxUV(new THREE.BoxGeometry(40, 5, 7).translate(0, 2.5, 0), 1.8), new THREE.MeshStandardMaterial({ map: boardT, color: 0xf0ebe0, roughness: 0.9 })); b.position.set(-16.5, 0, ROWZ + 6.5); b.castShadow = b.receiveShadow = true; rowFarm.add(b);
    const r = kit.box(rowFarm, [40.6, 0.3, 7.8], 0xa86a52, [-16.5, 5, ROWZ + 6.5]); }
  occB.push([-36, -1, ROWZ - KR - 1, 3, RA + 2.4, ROWZ + 11, () => rowFarm.visible]);
  // yard wall for the ending + a few yard people
  { const L = WALL.x1 - WALL.x0; const m = new THREE.Mesh(boxUV(new THREE.BoxGeometry(L, WALL.h, WALL.d).translate(0, WALL.h / 2, 0), 1.4, [(WALL.x0 + WALL.x1) / 2, 0, WALL.z]), new THREE.MeshStandardMaterial({ map: brickT, color: BRICK, roughness: 0.95 })); m.position.set((WALL.x0 + WALL.x1) / 2, 0, WALL.z); m.castShadow = m.receiveShadow = true; scene.add(m);
    kit.box(scene, [L + 0.1, 0.08, WALL.d + 0.12], 0xb7a48e, [(WALL.x0 + WALL.x1) / 2, WALL.h, WALL.z]);
    occB.push([WALL.x0 - 0.4, -1, WALL.z - 0.6, WALL.x1 + 0.4, WALL.h + 0.4, WALL.z + 0.6]); }
  const yardFolk = [];
  for (let n = 0; n < 3; n++) { const p = kit.person(scene, [0, 0, 0]); p.children[0].material = kit.mat([0x8a5a4a, 0x4f6f8f, 0x6f8a5a][n]); yardFolk.push(p); }

  // ---------------- particles ----------------
  const _o = new THREE.Object3D();
  const mkIM = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; scene.add(m); return m; };
  const NHEAT = 70, heatIM = mkIM(new THREE.BoxGeometry(0.06, 0.5, 0.06), new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0.75, depthWrite: false }), NHEAT);
  const rHt = rng(8), heatP = []; for (let n = 0; n < NHEAT; n++) heatP.push({ a: rHt(), b: rHt(), ph: rHt(), v: 0.8 + rHt() * 0.4 });
  const NST = 90, steamIM = mkIM(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false }), NST);
  steamIM.renderOrder = 5;
  const rSt = rng(9), steamP = []; for (let n = 0; n < NST; n++) steamP.push({ a: rSt(), b: rSt(), ph: rSt(), v: 0.8 + rSt() * 0.4 });
  const NRN = 110, rainIM = mkIM(new THREE.BoxGeometry(0.03, 0.45, 0.03), new THREE.MeshBasicMaterial({ color: 0x5fb4f0 }), NRN);
  const rRn = rng(10), rainP = []; for (let n = 0; n < NRN; n++) rainP.push({ a: rRn(), b: rRn(), ph: rRn(), v: 0.8 + rRn() * 0.4 });
  const NWS = 60, windIM = mkIM(new THREE.BoxGeometry(1.6, 0.04, 0.04), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }), NWS);
  const rWs = rng(12), windP = []; for (let n = 0; n < NWS; n++) windP.push({ a: rWs(), b: rWs(), ph: rWs(), v: 0.8 + rWs() * 0.4 });
  const NSH = 60, shovIM = mkIM(coneGeo, new THREE.MeshStandardMaterial({ color: hopDry, flatShading: true, roughness: 0.9 }), NSH);
  const rSh = rng(13), shovP = []; for (let n = 0; n < NSH; n++) shovP.push({ a: rSh(), b: rSh(), ph: rSh() });

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const legsG = gus.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry');
  // the angel imprint
  const angel = new THREE.Group(); angel.position.set(GG.x, GG.y + 0.006, GG.z); scene.add(angel);
  const angelMat = new THREE.MeshBasicMaterial({ color: 0x667a30, transparent: true, opacity: 0, depthWrite: false });
  { const b = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), angelMat); b.scale.set(1.45 * GS2, 0.95 * GS2, 1); b.rotation.x = -Math.PI / 2; angel.add(b);
    const hd = new THREE.Mesh(new THREE.CircleGeometry(0.3, 18), angelMat); hd.position.set(-0.72 * GS2, 0, 0); hd.rotation.x = -Math.PI / 2; angel.add(hd);
    for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.CircleGeometry(1.05 * GS2, 24, -0.75, 1.5), angelMat); f.rotation.x = -Math.PI / 2; f.rotation.z = s * Math.PI / 2; f.position.set(0, 0, 0); angel.add(f); }
    const tl = new THREE.Mesh(new THREE.PlaneGeometry(0.55 * GS2, 0.45 * GS2), angelMat); tl.rotation.x = -Math.PI / 2; tl.position.set(0.72 * GS2, 0, 0); angel.add(tl); }

  // ---------------- word times ----------------
  const wn = {
    soggy: wAt(/^soggy/i, 0, 2.0), eighty: wAt(/^(80|eighty)/i, 1, T0(1) + 0.9), spoil: wAt(/^spoil/i, 1, T1(1) - 0.5),
    spread: wAt(/^spread/i, 2, T0(2) + 1.2), air: wAt(/^air/i, 2, T1(2) - 0.6),
    days: wAt(/^days/i, 3, T0(3) + 1.5), cart: wAt(/^cart/i, 3, T1(3) - 1.4),
    brick: wAt(/^brick/i, 4, T0(4) + 1.2), furnace: wAt(/^furnace/i, 4, T0(4) + 2.0),
    slatted: wAt(/^slatted/i, 5, T0(5) + 0.6), horse: wAt(/^horsehair/i, 5, T0(5) + 1.5), hops5: wAt(/^hops/i, 5, T0(5) + 2.6), thirty: wAt(/^(30|thirty)/i, 5, T1(5) - 1.0),
    hot: wAt(/^hot/i, 6, T0(6) + 0.1),
    gentle: wAt(/^gentle/i, 7, T0(7) + 1.6), seventy: wAt(/^(70|seventy)/i, 7, T1(7) - 1.5), scorch: wAt(/^scorch/i, 7, T1(7) - 0.6),
    cone: wAt(/^cone/i, 8, T0(8) + 1.3), chimney: wAt(/^chimney/i, 8, T0(8) + 2.4),
    rain: wAt(/^rain/i, 9, T0(9) + 0.1), cowl: wAt(/^cowl/i, 9, T1(9) - 0.5),
    swings: wAt(/^swing/i, 10, T0(10) + 0.6), away: wAt(/^away/i, 10, T0(10) + 2.0), suck: wAt(/^suck/i, 10, T1(10) - 1.0),
    ten: wAt(/^(10|ten)/i, 11, T0(11) + 0.5), go11: wAt(/^go$/i, 11, T0(11) + 2.2), cool: wAt(/^cool/i, 11, T1(11) - 0.5),
    pressed: wAt(/^pressed/i, 12, T0(12) + 0.3), pockets: wAt(/^pockets/i, 12, T0(12) + 1.8), two: wAt(/^(two|2)/i, 12, T1(12) - 1.0),
    flops: wAt(/^flops/i, 13, T1(13) - 0.9), stands: wAt(/^stands/i, 14, T0(14) + 1.6), admires: wAt(/^admires/i, 14, T1(14) - 0.9),
    round: wAt(/^round/i, 15, T0(15) + 1.5), n1800: wAt(/^(1800|eighteen)/i, 15, T0(15) + 2.7), efficient: wAt(/^efficient/i, 15, T1(15) - 0.6),
    swung: wAt(/^swung/i, 16, T0(16) + 1.3), squareW: wAt(/^square/i, 16, T1(16) - 0.6),
    homes: wAt(/^homes/i, 17, T0(17) + 2.3), live: wAt(/^live/i, 17, T1(17) - 1.0),
  };

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  Hh(lbl('SOGGY HARVEST', GRN), Math.max(0.5, wn.soggy - 0.1), T0(1), 0, YA, 0.12);
  Hh(lbl('≈ 80% WATER', BLU), wn.eighty - 0.1, T0(2), 0, YA, 0.13);
  Hh(lbl('SPOILS FAST', ORG), wn.spoil - 0.15, T0(2), 0, YB, 0.11);
  Hh(lbl('AIR DRY?', WRM), wn.air - 0.2, T0(3), 0, YA, 0.13);
  Hh(lbl('DAYS...', ORG), wn.days - 0.1, T0(4), 0, YA, 0.13);
  Hh(lbl('MORE CARTS!', ORG), wn.cart - 0.1, T0(4), 0, YB, 0.11);
  Hh(lbl('BRICK KILN', WRM), wn.brick - 0.1, T0(5), 0, YA, 0.12);
  Hh(lbl('FURNACE', ORG), wn.furnace - 0.1, T0(5), 0, YB, 0.12);
  Hh(lbl('SLATTED FLOOR', WRM), wn.slatted - 0.1, wn.thirty - 0.15, 0, YA, 0.12);
  Hh(lbl('HORSEHAIR CLOTH', YEL), wn.horse - 0.1, T0(6), 0, YB, 0.11);
  Hh(lbl('≈ 30 CM OF HOPS', GRN), wn.thirty - 0.1, T0(6), 0, YA, 0.12);
  Hh(lbl('HOT AIR RISES', ORG), wn.hot + 0.1, T0(7), 0, YA, 0.12);
  Hh(lbl('UNDER ≈ 70°C', YEL), wn.seventy - 0.1, T0(8), 0, YA, 0.13);
  Hh(lbl('OR THEY SCORCH', ORG), wn.scorch - 0.15, T0(8), 0, YB, 0.11);
  Hh(lbl('LIKE A CHIMNEY', WRM), wn.chimney - 0.1, T0(9), 0, YA, 0.12);
  Hh(lbl('RAIN GETS IN', BLU), wn.rain + 0.1, T0(10), 0, YA, 0.12);
  Hh(lbl('WHITE COWL', '#ffffff'), wn.cowl - 0.05, T0(10), 0, YB, 0.12);
  Hh(lbl('TURNS DOWNWIND', WRM), wn.away - 0.15, T0(11), 0, YA, 0.12);
  Hh(lbl('EXTRA DRAW', GRN), wn.suck - 0.1, T0(11), 0, YB, 0.12);
  Hh(lbl('≈ 10 HOURS', YEL), wn.ten - 0.1, T0(12), 0, YA, 0.13);
  Hh(lbl('COOLING FLOOR', WRM), wn.cool - 0.3, T0(12), 0, YB, 0.11);
  Hh(lbl('POCKET', WRM), wn.pockets - 0.1, T0(13), 0, YA, 0.13);
  Hh(lbl('≈ 2 M LONG', YEL), wn.two - 0.1, T0(13), 0, YB, 0.12);
  Hh(kit.bubble(scene, 'Cone angel!', [0, 0, 0], 1), wn.admires - 0.2, T0(15), -0.2, 0.68, 0.11);
  Hh(lbl('ROUND KILNS', WRM), wn.round - 0.1, T0(16), 0, YA, 0.12);
  Hh(lbl('c. 1800', YEL), wn.n1800 - 0.1, T0(16), 0, YB, 0.12);
  Hh(lbl('BACK TO SQUARE', WRM), wn.swung, T0(17), 0, YA, 0.12);
  Hh(lbl('NOW HOMES', GRN), wn.homes - 0.15, T0(18), 0, YA, 0.13);
  Hh(lbl('LIVING IN THE KILN', WRM), wn.live - 0.1, T0(18), 0, YB, 0.11);
  Hh(lbl('KENT OAST HOUSE'), T0(18) + 0.3, END + 1, 0, 1.3, 0.09);
  Hh(lbl('Hop kiln · Kent, England', WRM), T0(18) + 0.8, T0(19), 0, 0.88, 0.07);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(19) + 0.6, END + 1, 0.55, -0.42, 0.1);

  // ---------------- timeline helpers ----------------
  const focusSun = (x, y, z, o = [90, 160, -110]) => { sun.target.position.set(x, y, z); sun.position.set(x + o[0], y + o[1], z + o[2]); sun.target.updateMatrixWorld(); };
  const between = (t, a, b) => t >= a && t < b;
  const kilnCut = t => between(t, T0(SN.kiln), T0(SN.cowl)) || between(t, T0(SN.hours), T0(SN.round)) || between(t, T0(SN.homes), T0(SN.reveal));
  const barnOn = t => t >= T0(SN.hours);
  const barnCut = t => between(t, T0(SN.hours), T0(SN.round));
  const riseK = t => prog(t, wn.brick - 0.5, 1.6, ease.out);
  const slatK = (t, k) => prog(t, wn.slatted - 0.4 + k * 0.035, 0.45, ease.out);
  const clothK = t => prog(t, wn.horse - 0.2, 0.9, ease.inOut);
  const hopsK = t => prog(t, wn.hops5 - 0.2, Math.max(0.6, wn.thirty - wn.hops5 + 0.1), ease.out);
  const dryK = t => prog(t, wn.ten - 0.2, 1.4, ease.inOut);
  const emptyK = t => prog(t, wn.go11 - 0.2, 2.4, ease.inOut);
  const heapK = t => prog(t, wn.go11, 2.6, ease.out);
  const roofK = t => prog(t, wn.cone - 0.35, 0.6, ease.in);
  const cowlK = t => prog(t, wn.cowl - 0.6, 0.55, ease.in);
  const windPhi = t => lerp(0, -2.3, prog(t, wn.swings - 0.35, 0.9, ease.inOut));
  const cowlYaw = t => t < T0(SN.vane) ? 0 : lerp(0, 2.3, prog(t, wn.swings - 0.05, 0.9, ease.back));
  const morphK = (t, k) => t < T0(SN.square) ? prog(t, wn.round - 0.2 + k * 0.28, 0.5, ease.inOut) : 1 - prog(t, wn.swung - 0.3 + k * 0.22, 0.5, ease.inOut);
  const homeK = t => prog(t, wn.homes - 0.6, 0.6, ease.back);

  // ---------------- per-frame update ----------------
  on(t => {
    setGolden(prog(t, T0(SN.reveal) - 0.3, 1.4));
    scene.fog.near = 200; scene.fog.far = 1200;
    if (t < T0(SN.kiln)) focusSun(0, 0, 10); else if (t >= T0(SN.round) && t < T0(SN.homes)) focusSun(-16, 0, ROWZ); else focusSun(4, 0, 0, t >= T0(SN.reveal) ? [-150, 90, -120] : [90, 160, -110]);
    pickers.forEach(o => { o.p.rotation.y = 0.5 * Math.sin(t * 1.3 + o.ph); o.p.position.y = Math.abs(Math.sin(t * 3 + o.ph)) * 0.03; });

    // ---- hook cart + gauge ----
    cart0.g.visible = t < T0(SN.naive);
    const spoilK = prog(t, wn.spoil - 0.6, 1.2);
    cart0.heapM.color.setHex(hopGreen).lerp(new THREE.Color(0x7a7040), 0.6 * spoilK);
    cart0.hd.rotation.z = 0.1 * Math.sin(t * 2);
    gauge.visible = between(t, T0(SN.water), T0(SN.naive));
    fill.scale.y = Math.max(0.01, 0.8 * prog(t, wn.eighty - 0.9, 1.0, ease.out));

    // ---- naive barn, carts arriving, clock ----
    naive.visible = between(t, T0(SN.naive), T0(SN.kiln));
    if (naive.visible) {
      const sp = prog(t, wn.spread - 0.4, 1.4, ease.out), rot = prog(t, wn.days, 2.5);
      nConeMat.color.setHex(0xffffff).lerp(new THREE.Color(0xa09060), 0.5 * rot);
      nCones.forEach((c, n) => {
        const k = clamp((sp - c.d * 0.35) / 0.65), q = ease.out(k);
        _o.position.set(lerp(c.from[0], c.to[0], q), lerp(c.from[1], c.to[1], q) + 1.0 * Math.sin(Math.PI * q), lerp(c.from[2], c.to[2], q));
        _o.rotation.set(q * 3, c.ry, 0); _o.scale.set(0.13, 0.2, 0.13); _o.updateMatrix(); nConeIM.setMatrixAt(n, _o.matrix);
      });
      nConeIM.instanceMatrix.needsUpdate = true;
    }
    [cartA, cartB].forEach((c, k) => {
      c.g.visible = naive.visible;
      const ta = (k ? wn.cart + 0.4 : T0(SN.naive) + 0.2), arr = prog(t, ta, 3.0, ease.out);
      const x = lerp(14 + k * 8, NB.x + NBW / 2 + 4.5 + k * 6.5, arr);
      c.g.position.set(x, 0, NB.z + (k ? 1.6 : -1.4)); c.g.rotation.y = Math.PI;
      const moving = arr > 0.01 && arr < 0.98;
      c.legs.forEach((l, i) => { l.rotation.z = moving ? 0.4 * Math.sin(t * 10 + i * 1.6) : 0; });
      c.wheels.forEach(w => { w.rotation.y = -x * 1.8; });
    });
    clock.visible = between(t, wn.days - 0.4, T0(SN.kiln)) || between(t, wn.ten - 0.5, T0(SN.pocket));
    if (clock.visible) {
      const sp = t < T0(SN.kiln) ? (t - wn.days) * 9 : (t - wn.ten) * 6;
      handM.rotation.z = -sp * 2 * Math.PI / 6; handH.rotation.z = -sp * 2 * Math.PI / 72;
      if (t < T0(SN.kiln)) clock.position.set(NB.x + 2, 7.2, NB.z - 1); else clock.position.set(4.4, 1.5, -6.6);
      clock.scale.setScalar(ease.back(clamp((t - (t < T0(SN.kiln) ? wn.days : wn.ten) + 0.4) / 0.4)) + 0.001);
    }

    // ---- hero kiln ----
    hero.visible = t >= T0(SN.kiln);
    cowl.visible = t >= wn.cowl - 0.6;
    const cut = kilnCut(t);
    planeK.constant = cut ? 0 : 1e4;
    planeY.constant = t < T0(SN.floor) ? lerp(0.0, KH + 0.2, riseK(t)) : 1e4;
    kRim.visible = riseK(t) > 0.97;
    furnace.visible = t < T0(SN.homes);
    const fl = 0.8 + 0.2 * Math.sin(t * 13) + 0.1 * Math.sin(t * 29);
    const fireOn = prog(t, wn.furnace - 0.3, 0.5);
    fireMat.emissiveIntensity = (0.3 + 1.0 * fl) * fireOn;
    flames.forEach((f, k) => { f.visible = fireOn > 0.1 && t < T0(SN.homes); f.scale.set(1, (0.7 + 0.5 * Math.sin(t * 11 + k * 2)) * fireOn + 0.01, 1); });
    fireLight.intensity = cut && t < T0(SN.homes) ? 7 * fl * fireOn : 0;
    // floor
    const floorOn = t >= T0(SN.floor) && t < T0(SN.homes);
    slats.forEach((m, k) => { const s = slatK(t, k); m.visible = floorOn && s > 0.01; m.position.set(m.userData.x, DF, -(1 - s) * 7); });
    joists.forEach(m => { m.visible = floorOn; });
    const ck = clothK(t);
    cloth.visible = floorOn && ck > 0.01; cloth.material.clippingPlanes[2].constant = lerp(-KR, KR, ck);
    clothRoll.visible = floorOn && ck > 0.01 && ck < 0.99; clothRoll.position.set(lerp(-KR, KR, ck), DF + 0.14, 0.15);
    const hk = hopsK(t), ek = emptyK(t);
    const depth = 0.3 * hk * (1 - ek);
    hopsLayer.visible = floorOn && depth > 0.01; hopsLayer.scale.y = Math.max(0.01, depth);
    kCones.visible = hopsLayer.visible; kCones.position.y = DF + 0.07 + depth;
    const dk = dryK(t);
    hopsMat.color.setHex(hopGreen).lerp(new THREE.Color(hopDry), dk); coneMatK.color.copy(hopsMat.color);
    thermo.visible = between(t, T0(SN.gentle), T0(SN.twist));
    const tempK = t < wn.seventy ? prog(t, T0(SN.gentle) + 0.2, wn.seventy - T0(SN.gentle), ease.out) * 0.8 : 0.8 + 0.03 * Math.sin((t - wn.seventy) * 5) - 0.06 * prog(t, wn.scorch - 0.2, 0.6);
    tFill.scale.y = Math.max(0.02, tempK);
    // roof + cowl
    const rk = roofK(t);
    roofG.visible = t >= wn.cone - 0.35; roofG.position.y = (1 - rk) * 7;
    if (t >= wn.cone - 0.35 && t < wn.cone + 0.6) roofG.position.y += Math.max(0, Math.sin((t - wn.cone - 0.25) * 14)) * 0.12 * (1 - prog(t, wn.cone + 0.25, 0.35));
    const cwk = cowlK(t);
    cowl.position.set(0, RA - 0.05 + (1 - cwk) * 5, 0);
    cowl.rotation.y = cowlYaw(t) + (t > wn.cowl && t < wn.cowl + 0.5 ? 0.05 * Math.sin((t - wn.cowl) * 30) * (1 - prog(t, wn.cowl, 0.5)) : 0);
    if (t >= T0(SN.homes)) cowl.rotation.y = 2.3 + 0.15 * Math.sin(t * 0.7);
    // homes
    const hmk = t >= T0(SN.homes) ? homeK(t) : 0;
    home.visible = t >= T0(SN.homes) && cut && hmk > 0.01;
    home.scale.set(1, Math.max(0.01, hmk), 1); home.position.y = DF * (1 - Math.max(0.01, hmk));
    windows.forEach((w, k) => { const s = t >= T0(SN.homes) ? prog(t, wn.homes - 0.5 + k * 0.08, 0.35, ease.back) : 0; w.visible = s > 0.01; w.scale.setScalar(Math.max(0.01, s)); });
    winMat.emissiveIntensity = 0.5 + 0.5 * prog(t, T0(SN.reveal), 1.5);

    // ---- barn ----
    barn.visible = barnOn(t);
    planeB.constant = barnCut(t) ? 1.0 : 1e4;
    heapG.visible = t >= wn.go11;
    heap.scale.y = Math.max(0.01, heapK(t)); heap.position.y = CF;
    heapG.children[1].visible = heapK(t) > 0.95;
    const pressing = t >= T0(SN.pocket);
    const strokes = pressing ? clamp((t - wn.pressed + 0.3) / 0.9) : 0;
    plunger.position.y = 2.0 - (pressing ? 1.0 * Math.abs(Math.sin((t - wn.pressed) * 3.2)) * (t > wn.pressed - 0.3 ? 1 : 0) : 0);
    const fillS = pressing ? prog(t, wn.pressed - 0.2, 2.6, ease.out) : 0;
    sack.visible = t >= T0(SN.pocket) - 0.01;
    sack.scale.set(0.7 + 0.3 * fillS, 1, 0.7 + 0.3 * fillS);
    // worker: shovelling in S11, at the press in S12, by the press otherwise
    if (t < T0(SN.pocket)) { worker.position.set(lerp(1.4, 3.2, prog(t, wn.go11 - 0.6, 1.2)), CF, -0.4); worker.rotation.y = 0; shovel.rotation.z = 0.5 * Math.sin(t * 6) * (t > wn.go11 - 0.3 ? 1 : 0); worker.rotation.z = -0.15 * Math.abs(Math.sin(t * 6)) * (t > wn.go11 - 0.3 ? 1 : 0); }
    else { worker.position.set(PK.x + 0.9, CF, PK.z - 0.9); worker.rotation.y = Math.PI * 0.75; worker.rotation.z = 0; shovel.rotation.z = -0.4; }
    worker.visible = barn.visible && t < T0(SN.round);

    // ---- extras / far / row farm / yard folk ----
    extras.visible = t >= T0(SN.reveal);
    far.visible = t >= T0(SN.homes);
    rowFarm.visible = between(t, T0(SN.round), T0(SN.homes));
    rowK.forEach((o, k) => {
      const m = morphK(t, k);
      // card flip: square -> round at m = 0.5
      const sR = clamp((m - 0.5) / 0.5), sS = clamp((0.5 - m) / 0.5);
      o.r.visible = sR > 0.01; o.r.scale.set(Math.max(0.01, sR), 1, 1);
      o.s.visible = sS > 0.01 || m <= 0.0; o.s.scale.set(Math.max(0.01, m <= 0 ? 1 : sS), 1, 1);
      o.r.position.y = 0.4 * Math.sin(Math.PI * clamp(m)); o.s.position.y = o.r.position.y;
    });
    yardFolk.forEach((p, n) => { p.visible = t >= T0(SN.reveal) || between(t, T0(SN.kiln), T0(SN.floor)); const a = t * 0.3 + n * 2.1; p.position.set([-6, 18, -9][n] + 2.5 * Math.cos(a), 0, [-9, -8, -14][n] + 1.2 * Math.sin(a)); p.rotation.y = -a; });
  });

  // ---------------- camera ----------------
  const fA = t => lerp(-1.70, -1.84, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [Math.cos(a), Math.sin(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }

  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.16 }));
  dir.post.push((t, cam) => { const end = t >= T0(SN.follow) ? 0.4 : 1, hk = t < T0(1) ? 1.8 : 1.9; cam.rotateY(end * hk * (0.012 * Math.sin(t * 4.7) + 0.005 * Math.sin(t * 11.3))); cam.rotateX(end * hk * (0.01 * Math.sin(t * 5.9 + 1) + 0.003 * Math.sin(t * 13.1))); if (t < T0(1)) { cam.rotateZ(0.08 * Math.sin(t * 2.6)); } cam.updateMatrixWorld(); });
  // particles
  dir.post.push((t, cam) => {
    const cut = kilnCut(t);
    // heat ribbons (S5-S7)
    const heatOn = t >= wn.furnace && t < T0(SN.twist) && cut;
    heatIM.visible = heatOn;
    if (heatOn) heatP.forEach((o, n) => {
      const p = (o.ph + t * 0.55 * o.v) % 1, y = 1.1 + p * (DF + 1.2 - 1.1), sp = 0.3 + 1.6 * p;
      const x = (o.a - 0.5) * 2 * sp + 0.12 * Math.sin(t * 5 + n), z = 0.15 + o.b * (KR - 0.6) * Math.min(1, sp);
      const s = Math.min(1, p / 0.1, (1 - p) / 0.15) * (t < wn.hot - 0.2 && t < T0(SN.hot) ? 0.5 : 1);
      _o.position.set(x, y, z); _o.rotation.set(0, 0, 0.3 * Math.sin(t * 4 + n)); _o.scale.set(1, Math.max(0.02, s), 1); _o.updateMatrix(); heatIM.setMatrixAt(n, _o.matrix);
    });
    if (heatOn) heatIM.instanceMatrix.needsUpdate = true;
    // steam (S6-S10): rises from the hops, funnels up the cone, out of the top / cowl mouth
    const stOn = (t >= wn.hot && t < T0(SN.cowl) && cut) || (t >= T0(SN.cowl) && t < T0(SN.hours));
    steamIM.visible = stOn;
    if (stOn) {
      const roofOn = t >= wn.cone, fast = t >= wn.suck - 0.2 ? 1.8 : 1, phi = -cowl.rotation.y;
      steamP.forEach((o, n) => {
        const p = (o.ph + t * 0.28 * o.v * fast) % 1;
        let x, y, z, s;
        if (!roofOn) { y = DF + 0.4 + p * 3.2; const r = (KR - 0.4) * o.a; x = Math.cos(o.b * 6.28) * r; z = Math.abs(Math.sin(o.b * 6.28)) * r + 0.1; s = 0.12 + 0.2 * p; }
        else {
          const y0 = DF + 0.4, yTop = RA + 0.5, u = p;
          y = lerp(y0, yTop + 1.5, u); const rr = y < KH ? (KR - 0.5) * o.a : (y < RA ? lerp(KR - 0.5, TOPR - 0.1, (y - KH) / (RA - KH)) * o.a : 0.25 * o.a);
          x = Math.cos(o.b * 6.28) * rr; z = Math.sin(o.b * 6.28) * rr; if (cut) z = Math.abs(z) + 0.1;
          if (y > RA + 0.3) { const e = y - RA - 0.3; if (t >= wn.cowl) { x += Math.cos(phi) * e * 1.4 * fast; z += Math.sin(phi) * e * 1.4 * fast; y = RA + 0.3 + e * 0.35; } }
          s = 0.12 + 0.25 * u;
        }
        s *= Math.min(1, p / 0.1, (1 - p) / 0.15);
        if (!cut && roofOn && y < RA - 0.1) s = 0;
        _o.position.set(x, y, z); _o.rotation.set(0, 0, 0); _o.scale.setScalar(Math.max(0.01, s)); _o.updateMatrix(); steamIM.setMatrixAt(n, _o.matrix);
      });
      steamIM.instanceMatrix.needsUpdate = true;
    }
    // rain (S9)
    const rnOn = t >= T0(SN.cowl) && t < T0(SN.vane);
    rainIM.visible = rnOn;
    if (rnOn) rainP.forEach((o, n) => {
      const p = (o.ph + t * 0.9 * o.v) % 1, a = o.a * 6.28, r = Math.sqrt(o.b) * 3.2;
      let x = Math.cos(a) * r, z = Math.sin(a) * r, y = lerp(RA + 7, 0, p), s = 1;
      const inTop = r < 0.55;
      if (inTop) { const covered = t >= wn.cowl - 0.05; const yStop = covered ? RA + 2.2 : RA - 1.0; if (y < yStop) { if (covered) { const e = yStop - y; x = Math.cos(a) * (r + e * 0.6); z = Math.sin(a) * (r + e * 0.6); y = yStop - e * 0.5; s = Math.max(0, 1 - e / 2); } else s = 0; } }
      else { const rf = r < RR ? lerp(RA, KH, (r - TOPR) / (RR - TOPR)) : 0; if (y < rf) s = 0; }
      _o.position.set(x, y, z); _o.rotation.set(0, 0, 0); _o.scale.setScalar(s); _o.updateMatrix(); rainIM.setMatrixAt(n, _o.matrix);
    });
    if (rnOn) rainIM.instanceMatrix.needsUpdate = true;
    // wind streaks around the cowl (S10)
    const wOn = t >= T0(SN.vane) && t < T0(SN.hours);
    windIM.visible = wOn;
    if (wOn) { const phi = windPhi(t), dx = Math.cos(phi), dz = Math.sin(phi), px = -dz, pz = dx;
      windP.forEach((o, n) => {
        const p = (o.ph + t * 0.7 * o.v) % 1, along = lerp(-7, 7, p), side = (o.a - 0.5) * 5, y = RA + 0.5 + o.b * 2.2;
        _o.position.set(dx * along + px * side, y, dz * along + pz * side); _o.rotation.set(0, -phi, 0); _o.scale.set(Math.min(1, p / 0.1, (1 - p) / 0.1) + 0.01, 1, 1); _o.updateMatrix(); windIM.setMatrixAt(n, _o.matrix);
      });
      windIM.instanceMatrix.needsUpdate = true; }
    // shovelled hops (S11)
    const shOn = t >= wn.go11 - 0.2 && t < T0(SN.pocket);
    shovIM.visible = shOn;
    if (shOn) shovP.forEach((o, n) => {
      const p = (o.ph + t * 0.8) % 1, A = V3(0.6 + o.a * 1.2, DF + 0.35, -0.2 - o.b * 0.3), B = V3(HEAP.x0 + 0.4 + o.a * 3.2, CF + HEAP.h + 0.1, -0.5 + o.b * 0.4);
      _o.position.set(lerp(A.x, B.x, p), lerp(A.y, B.y, p) + 1.6 * Math.sin(Math.PI * p), lerp(A.z, B.z, p)); _o.rotation.set(p * 6, o.a * 3, 0); _o.scale.set(0.13, 0.2, 0.13); _o.updateMatrix(); shovIM.setMatrixAt(n, _o.matrix);
    });
    if (shOn) shovIM.instanceMatrix.needsUpdate = true;
    // clock faces the camera
    if (clock.visible && t >= T0(SN.kiln)) {
      const fw = new THREE.Vector3(); cam.getWorldDirection(fw); const up = cam.up.clone();
      clock.position.copy(cam.position).addScaledVector(fw, 7).addScaledVector(up, -1.2);
      clock.traverse(o => { if (o.material) { o.material.depthTest = false; o.renderOrder = 10; } });
    }
    if (clock.visible) clock.lookAt(cam.position);
  });

  // ---- Gus (gag + ending) ----
  on(t => {
    let gOn = false;
    gus.scale.setScalar(GS);
    angelMat.opacity = 0;
    angel.visible = t >= T0(SN.gag1) && t < T0(SN.round);
    if (t >= T0(SN.gag1) && t < T0(SN.round)) {
      gOn = true; gus.scale.setScalar(GS2);
      const H = CF + HEAP.h;
      const walkK = prog(t, T0(SN.gag1) + 0.2, wn.flops - T0(SN.gag1) - 0.5, ease.linear);
      const flopK = prog(t, wn.flops - 0.15, 0.3, ease.in);
      const upK = prog(t, wn.stands - 0.1, 0.35, ease.out);
      wings.forEach(c => c.scale.set(1, 1, 1));
      head.rotation.set(0, 0, 0);
      if (flopK <= 0) {           // waddle across the heap toward the spot
        fold();
        gus.position.set(lerp(GG.x + 2.3, GG.x, walkK), H + Math.abs(Math.sin(t * 9)) * 0.03, GG.z);
        gus.rotation.set(0, Math.PI, 0.04 * Math.sin(t * 9));
        head.rotation.set(0, 0, 0.12 * Math.sin(t * 9));
        legsG.forEach((l, i) => { l.rotation.z = 0.4 * Math.sin(t * 9 + i * Math.PI); });
      } else if (upK <= 0) {      // flopped belly-down, sweeping wings out and in
        const sink = 0.2 * GS2 * flopK;
        gus.position.set(GG.x, H - sink + 0.25 * GS2 * Math.sin(Math.PI * flopK) * (1 - flopK), GG.z);
        gus.rotation.set(0, Math.PI, -0.18 * flopK);
        legsG.forEach(l => { l.rotation.z = 0; });
        const sw = Math.sin((t - wn.flops) * 7.5) * prog(t, wn.flops + 0.15, 0.3);
        wings.forEach(c => { c.rotation.set(0, c.userData.side * 0.55 * sw, 0); });
        head.rotation.set(0, 0.25 * Math.sin(t * 3), -0.1);
      } else {                    // up, stepping aside toward the camera, admiring the shape
        fold();
        const stepK = prog(t, wn.stands + 0.2, 0.6, ease.inOut);
        gus.position.set(GG.x - 0.25 * stepK, H - 0.2 * GS2 * (1 - upK) + Math.abs(Math.sin(t * 9)) * 0.03 * (stepK > 0 && stepK < 1 ? 1 : 0), GG.z - 0.85 * stepK);
        gus.rotation.set(0, lerp(Math.PI, Math.PI / 2 + 0.5, stepK), -0.18 * (1 - upK));
        legsG.forEach((l, i) => { l.rotation.z = stepK < 1 && stepK > 0 ? 0.4 * Math.sin(t * 9 + i * Math.PI) : 0; });
        head.rotation.set(0, -0.6 + 0.1 * Math.sin(t * 2), -0.25 + 0.15 * prog(t, wn.admires, 0.3));
        if (t > wn.admires - 0.1) { gus.scale.set(GS2, GS2 * (1 + 0.04 * Math.sin((t - wn.admires) * 10)), GS2 * 1.03); }
      }
      angelMat.opacity = 0.9 * prog(t, wn.stands, 0.35);
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true;
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(GEND).add(V3(-0.8 * (1 - landK), 0.2 * Math.sin(landK * Math.PI), -0.5 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      legsG.forEach(l => { l.rotation.z = 0; });
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.01 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));

  const hookZ = t => lerp(66, 17.5, ease.cruise(clamp(t / T0(1))));
  dir
    // S0 hook: rush down a hop-garden alley toward the cart
    .follow(T0(0), (t, u) => { const z = hookZ(t), k = ease.cruise(u); return { pos: [0.25 * Math.sin(t * 1.7), lerp(1.5, 2.5, k), z], look: [0.4 * Math.sin(t * 1.1), lerp(1.9, 1.3, k), z - 9] }; }, { fov: 74 })
    // S1 close orbit round the heaped cart, the water gauge fills
    .follow(T0(1), (t, u) => { const k = ease.cruise(u), a = lerp(-0.75, 0.35, k), R = lerp(4.2, 3.4, k); return { pos: [CART0.x + Math.sin(a) * R, lerp(2.7, 2.3, k), CART0.z - Math.cos(a) * R], look: [lerp(0.2, 0.9, k), 1.4, CART0.z] }; }, { fov: 60 })
    // S2 into the open barn: cones scatter over the floor
    .follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [NB.x + lerp(-3.5, 1.5, k), lerp(2.1, 2.6, k), NB.z - NBD / 2 - lerp(2.4, 2.0, k)], look: [NB.x + lerp(-1.5, 1.5, k), 0.4, NB.z + 0.5] }; }, { fov: 64 })
    // S3 rise over the barn: days tick by, more carts roll in
    .follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-13, -9, k), lerp(4.5, 8.5, k), lerp(-19, -21, k)], look: [lerp(-20, -18, k), lerp(2.2, 3.4, k), NB.z] }; }, { fov: 62 })
    // S4 the brick kiln rises (cutaway), furnace lights
    .follow(T0(4), (t, u) => { const k = ease.cruise(u), a = lerp(-1.45, 0.75, k), R = lerp(7.2, 5.4, k); return { pos: [Math.sin(a) * R, lerp(1.2, 5.2, k), -Math.cos(a) * R], look: [0, lerp(1.6, 3.6, k), 0.5] }; }, { fov: 62 })
    // S5 at drying-floor level: slats slide in, cloth unrolls, hops pour on
    .follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-4.2, 3.2, k), lerp(DF + 1.9, DF + 0.7, k), lerp(-4.0, -3.4, k)], look: [lerp(-1.3, 1.0, k), DF + 0.1, 0.7] }; }, { fov: 60 })
    // S6 low, looking up: hot air climbs through the slats
    .follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(2.8, -1.2, k), lerp(0.9, 3.4, k), lerp(-4.2, -3.6, k)], look: [lerp(0.4, -0.3, k), lerp(DF - 0.8, DF + 0.6, k), 0.8] }; }, { fov: 64 })
    // S7 the thermometer on the drying floor
    .follow(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-3.4, -2.6, k), lerp(DF + 1.4, DF + 1.1, k), lerp(-3.2, -2.6, k)], look: [-1.3, DF + 0.85, 0.3] }; }, { fov: 56 })
    // S8 the cone roof drops on, steam funnels up and out
    .follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(1.5, 6.5, k), lerp(4.0, 10.0, k), lerp(-7.5, -10.5, k)], look: [0, lerp(5.0, 8.0, k), 0.4] }; }, { fov: 62 })
    // S9 at the top: rain pours in, the cowl drops on
    .follow(T0(9), (t, u) => { const k = ease.cruise(u), a = lerp(-0.9, -0.3, k), R = lerp(6.6, 5.4, k); return { pos: [Math.sin(a) * R, lerp(11.6, 11.0, k), -Math.cos(a) * R], look: [0, lerp(10.6, 10.4, k), 0] }; }, { fov: 58 })
    // S10 close on the cowl: wind shifts, the vane swings it, damp air is sucked out
    .follow(T0(10), (t, u) => { const k = ease.cruise(u), a = lerp(0.5, -0.25, k), R = lerp(4.0, 3.5, k); return { pos: [Math.sin(a) * R, lerp(RA + 1.0, RA + 1.6, k), -Math.cos(a) * R], look: [0.3, RA + 0.95, 0] }; }, { fov: 58 })
    // S11 kiln + barn cutaway: hops dry, get shovelled across to the cooling floor
    .follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(1.2, 6.8, k), lerp(5.8, 4.4, k), lerp(-8.8, -7.6, k)], look: [lerp(2.2, 6.4, k), lerp(3.4, 3.2, k), 0.5] }; }, { fov: 62 })
    // S12 ground floor of the barn: the pocket hangs through the floor and is pressed full
    .follow(T0(12), (t, u) => { const k = ease.cruise(u); const a = lerp(-0.55, 0.75, k), R = lerp(3.5, 4.2, k); return { pos: [PK.x + Math.sin(a) * R, lerp(0.8, 4.8, k), PK.z - Math.cos(a) * R], look: [PK.x, lerp(1.2, 3.7, k), PK.z] }; }, { fov: 58 })
    // S13-S14 Gus on the cooling heap
    .follow(T0(13), (t, u) => { const k = ease.cruise(u); const a = lerp(1.0, -0.85, k), R = lerp(3.0, 2.7, k), cx = lerp(10.4, 9.2, k); return { pos: [cx + Math.sin(a) * R, lerp(CF + 2.9, CF + 2.5, k), GG.z - Math.cos(a) * R], look: [cx, CF + 0.35, lerp(0.45, 0.2, k)] }; }, { fov: 50 })
    // S15 along the farm row: square kilns flip to round
    .follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-42, -4, k), lerp(3.5, 7.0, k), ROWZ - lerp(12, 10, k)], look: [lerp(-30, -8, k), 5, ROWZ] }; }, { fov: 62 })
    // S16 low from the other end: back to square
    .follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(8, -6, k), lerp(2.2, 5.0, k), ROWZ - lerp(11, 13, k)], look: [lerp(-10, -17, k), 5.5, ROWZ] }; }, { fov: 64 })
    // S17 cutaway: the drying floor becomes a living room
    .follow(T0(17), (t, u) => { const k = ease.cruise(u); const a = lerp(-0.7, 0.3, k), R = lerp(6.0, 4.6, k); return { pos: [Math.sin(a) * R, lerp(DF + 2.4, DF + 1.3, k), 0.5 - Math.cos(a) * R], look: [lerp(-0.3, 0.3, k), DF + 0.8, 0.9] }; }, { fov: 60 })
    // S18 golden sweep past the oast cluster and the hop garden
    .follow(T0(18), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-11, 16, k), lerp(2.6, 6.5, k), lerp(-9.5, -10.5, k)], look: [lerp(-1, 10, k), lerp(4.6, 4.2, k), 2] }; }, { fov: 62 })
    // S19 Gus on the yard wall, camera gliding alongside
    .follow(T0(19), (t, u) => {
      const d = lerp(3.6, 3.3, clamp((t - T0(19)) / (END - T0(19)))), cy = GEND.y + 0.78;
      const [dx, dz] = camDirF(t);
      return { pos: [GEND.x + dx * d, cy, GEND.z + dz * d], look: [GEND.x, cy, GEND.z] };
    }, { fov: 34 });

  dir.punch([wn.eighty, wn.spoil, wn.days, wn.furnace, wn.thirty, wn.seventy, wn.chimney, wn.cowl, wn.away, wn.ten, wn.two, wn.admires, wn.n1800, wn.squareW, wn.homes, T0(18) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.cone + 0.25, type: 'thud' }, { t: wn.cowl, type: 'thud' }, { t: wn.eighty, type: 'ding' }, { t: wn.ten, type: 'ding' }, { t: wn.admires, type: 'ding' }, { t: T0(18) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const blocked = (p, t) => {
    if (p.y < 0.3) return 'ground';
    for (const b of occB) { if (b[6] && !b[6]()) continue; if (p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5] && (!b[8] || b[8](p))) return b[7] || 'box'; }
    if (hero.visible && Math.hypot(p.x, p.z) < KR + 0.4 && p.y < RA + 2.6) { if (!(kilnCut(t) && p.z < -0.3 && p.y < RA - 0.5)) return 'kiln'; }
    if (barn.visible && p.x > BX0 - 0.3 && p.x < BX1 + 0.4 && Math.abs(p.z) < BZ + 0.5 && p.y < RIDGE + 0.4) { if (!(barnCut(t) && (p.z < -1.3 || (p.y > CF + 1.4 && p.y < EAVE + 1.0)))) return 'barn'; if (Math.abs(p.y - CF) < 0.15 && p.z > -1.05) return 'floor'; }
    for (const c of carts) if (c.g.visible) { const q = c.g.position; if (Math.abs(p.x - q.x) < 3.5 && Math.abs(p.z - q.z) < 3.5 && p.y < 2.2 && Math.hypot(p.x - q.x, p.z - q.z) < 2.0) return 'cart'; }
    if (gus.visible && p.distanceTo(gus.position) < 0.6) return 'gus';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`kent-oast-house: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`kent-oast-house: camera check done, ${nBlk} blocked samples`);
  // Gus ending framing measure (portrait 9:16)
  {
    const body = gus.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.5);
    const headM = head.children.find(c => c.geometry && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.27);
    const aspect = 9 / 16, ext = m => { const pos = m.geometry.attributes.position, v = V3(0, 0, 0); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { x0, x1, y0, y1 }; };
    for (const t of [T0(SN.follow) + 0.8, (T0(SN.follow) + END) / 2, END - 0.04]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf = camera.fov, la = camera.aspect; camera.aspect = aspect; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / aspect)); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
      const b = ext(body), h = ext(headM), l = legsG.map(ext);
      const pct = y => ((1 - y) / 2 * 100).toFixed(1);
      const toCam = V3(camera.position.x - gus.position.x, 0, camera.position.z - gus.position.z).normalize(), fwd = V3(1, 0, 0).applyEuler(gus.rotation);
      console.error(`kent-oast-house: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
