// Zollverein Shaft XII, Essen — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Shaft at the origin. Twin-strut headframe legs reach out along x to two engine houses (x = ±44).
// The "path of coal" runs along -z: tipping hall, screening plant, washery, bunker, rail yard.
// Section diorama for the depth beat stands apart at x = -700.
import { withFollow, facadeTex, facadeGeo, girder, starMesh } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const TAU = Math.PI * 2;
  const W = words || [];
  const tw = (re, i, dflt) => { const w = W.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.05); return w ? w.s : dflt; };

  // ---------------- materials ----------------
  const brickTex = facadeTex({ base: '#9e4a32', course: '#873b28', steel: '#2a2a2f', glass: '#34414d', mull: '#2a2a2f' });
  const whiteTex = facadeTex({ base: '#efebe3', course: '#e4dfd5', steel: '#bdb8af', glass: '#c7d0d7', mull: '#bdb8af' });
  const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.9 });
  const whiteMat = new THREE.MeshStandardMaterial({ map: whiteTex, roughness: 0.9 });
  const roofMat = kit.mat(0x4a4d52);
  const roofWhite = kit.mat(0xdcd7cd);
  const BRICK = [brickMat, brickMat, roofMat, roofMat, brickMat, brickMat];
  const WHITE = [whiteMat, whiteMat, roofWhite, roofWhite, whiteMat, whiteMat];
  const steelRed = kit.mat(0x8f3426, { roughness: 0.6, metalness: 0.25 });
  const steelDark = kit.mat(0x2d2e33, { roughness: 0.6, metalness: 0.3 });
  const ironMat = kit.mat(0x3b3d42, { roughness: 0.7 });
  const coalMat = kit.mat(0x1b1b1e, { roughness: 0.5 });
  coalMat.flatShading = true;
  const orangeMat = kit.mat(0xff7a1a, { emissive: 0xff6a00, emissiveIntensity: 0.0, unique: true, roughness: 0.5 });
  const goldMat = kit.mat(0xf2c14e, { emissive: 0xffb300, emissiveIntensity: 0.35, metalness: 0.3, roughness: 0.4 });

  // ---------------- world ----------------
  kit.plane(scene, [3000, 3000], P.grass, [0, -0.06, 0]);
  kit.plane(scene, [150, 260], 0xd9d2c4, [0, -0.02, -70]);          // paved works yard
  kit.plane(scene, [150, 56], 0xcfc6b5, [0, -0.01, 36]);            // entrance plaza
  kit.plane(scene, [700, 14], 0x6d6f73, [0, 0.0, 100]);             // road
  kit.plane(scene, [700, 20], 0xbdb6a8, [0, 0.0, 78]);              // rail bed (hook)
  for (const z of [73.3, 74.7, 77.3, 78.7, 81.3, 82.7]) kit.box(scene, [700, 0.2, 0.25], 0x8e959c, [0, 0, z]);
  kit.plane(scene, [400, 12], 0xbdb6a8, [0, 0.0, -176]);            // rail yard behind the bunker
  for (const z of [-176.7, -175.3]) kit.box(scene, [400, 0.2, 0.25], 0x8e959c, [0, 0, z]);
  kit.city(scene, [-320, 112, 320, 320], { seed: 11, minH: 10, maxH: 40, cell: 24, fill: 0.85 });
  kit.city(scene, [-320, -340, 320, -200], { seed: 12, minH: 8, maxH: 36, cell: 24, fill: 0.8 });
  kit.city(scene, [-320, -200, -86, 66], { seed: 13, minH: 8, maxH: 30, cell: 24, fill: 0.75 });
  kit.city(scene, [86, -200, 320, 66], { seed: 14, minH: 8, maxH: 30, cell: 24, fill: 0.75 });
  const rT = rng(5);
  for (let x = -70; x <= 70; x += 7) kit.tree(scene, [x + rT() * 2, 0, 62 + rT() * 2], 1.2 + rT() * 0.4);
  for (let z = -150; z < 50; z += 9) { kit.tree(scene, [-74 - rT() * 4, 0, z], 1.2 + rT() * 0.5); kit.tree(scene, [74 + rT() * 4, 0, z], 1.2 + rT() * 0.5); }

  // hook trains (two tracks, opposite directions)
  const trains = [];
  function wagon(parent, color) {
    const g = new THREE.Group(); parent.add(g);
    kit.box(g, [8.6, 2.6, 2.9], color, [0, 0.9, 0]);
    for (let k = -4; k <= 4; k++) kit.box(g, [0.45, 2.7, 3.0], 0x1d1d20, [k * 0.95, 0.9, 0]);
    kit.box(g, [8.7, 0.35, 3.0], 0x1d1d20, [0, 2.2, 0]);
    const heap = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 0), coalMat); heap.scale.set(3.8, 0.8, 1.3); heap.position.y = 3.5; g.add(heap);
    for (const dx of [-3, 3]) for (const dz of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 10), ironMat); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.45, dz * 1.2); g.add(w); }
    return g;
  }
  for (const [z, v, col] of [[74, 15, 0xc9c2b4], [82, -13, 0xb8bcc0]]) {
    const ws = []; for (let n = 0; n < 34; n++) ws.push(wagon(scene, n % 4 === 0 ? 0xd98a3a : col));
    trains.push({ z, v, ws });
  }
  // sleepers under the hook tracks + overhead gantries (dense detail for the opening seconds)
  {
    const geo = new THREE.BoxGeometry(0.5, 0.18, 3.4), n = 540, im = new THREE.InstancedMesh(geo, kit.mat(0x2e2a28), n * 3), M = new THREE.Matrix4();
    for (let k = 0; k < n; k++) for (const [j, z] of [[0, 74], [1, 78], [2, 82]]) { M.makeTranslation(-260 + k * 0.6, 0.05, z); im.setMatrixAt(k * 3 + j, M); }
    im.receiveShadow = true; scene.add(im);
    for (let x = -240; x <= 60; x += 11) {
      for (const z of [66.5, 89.5]) kit.box(scene, [0.7, 10, 0.7], 0, [x, 0, z], { material: steelDark });
      kit.box(scene, [0.8, 0.9, 24], 0, [x, 9.6, 78], { material: steelDark });
      for (const z of [74, 82]) kit.box(scene, [0.25, 3.2, 0.25], 0, [x, 6.6, z], { material: steelDark });
    }
    kit.rod(scene, [-260, 6.6, 74], [60, 6.6, 74], 0.06, 0x222222); kit.rod(scene, [-260, 6.6, 82], [60, 6.6, 82], 0.06, 0x222222);
  }
  // rail-yard train (behind the bunker)
  const yardTrain = []; for (let n = 0; n < 12; n++) yardTrain.push(wagon(scene, 0x5a4a3f));
  // road traffic
  const cars = []; for (let n = 0; n < 22; n++) cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % 7], 0), lane: n % 2, x0: n * 31 });
  // visitors on the plaza
  const visitors = []; const rV = rng(17);
  for (let n = 0; n < 46; n++) visitors.push({ p: kit.person(scene, [0, 0, 0], 1), x0: -60 + rV() * 120, z: 14 + rV() * 44, v: (rV() > 0.5 ? 1 : -1) * (0.8 + rV() * 0.8) });

  // ---------------- naive version: lattice tower + random sheds ----------------
  const lattice = new THREE.Group(); scene.add(lattice);
  {
    const H = 38, B = 7;
    const cs = [[-B, -B], [B, -B], [B, B], [-B, B]];
    cs.forEach(([x, z]) => kit.rod(lattice, [x, 0, z], [x * 0.35, H, z * 0.35], 0.35, 0x34363b));
    for (let k = 0; k < 6; k++) {
      const y0 = k * H / 6, y1 = (k + 1) * H / 6, s0 = 1 - 0.65 * y0 / H, s1 = 1 - 0.65 * y1 / H;
      for (let e = 0; e < 4; e++) {
        const [ax, az] = cs[e], [bx, bz] = cs[(e + 1) % 4];
        kit.rod(lattice, [ax * s0, y0, az * s0], [bx * s1, y1, bz * s1], 0.18, 0x34363b);
        kit.rod(lattice, [bx * s0, y0, bz * s0], [ax * s1, y1, az * s1], 0.18, 0x34363b);
        kit.rod(lattice, [ax * s1, y1, az * s1], [bx * s1, y1, bz * s1], 0.2, 0x34363b);
      }
    }
    const wl = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 6, 18), ironMat); wl.position.set(0, H + 2.5, 0); lattice.add(wl);
    lattice.userData.wheel = wl;
  }
  const sheds = []; const rS = rng(23);
  const shedCols = [0x8a7a64, 0x6f7f86, 0xa58e6b, 0x7d6a5a, 0x9aa2a6, 0x5f6b5a, 0xb59a7a];
  for (let n = 0; n < 16; n++) {
    const a = rS() * TAU, r = 16 + rS() * 30;
    const g = new THREE.Group(); g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r * 0.9 - 8); g.rotation.y = rS() * TAU; scene.add(g);
    const w = 6 + rS() * 8, h = 4 + rS() * 6, d = 5 + rS() * 7;
    kit.box(g, [w, h, d], shedCols[n % 7], [0, 0, 0]);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(d * 0.62, d * 0.62, w + 0.6, 3), kit.mat(0x5b4d44)); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 6;
    roof.position.y = h + d * 0.3; roof.scale.set(1, 1, 0.5); roof.castShadow = true; g.add(roof);
    if (rS() > 0.5) kit.box(g, [1, 5, 1], 0x5b4d44, [w * 0.3, h, 0]);
    g.userData.k = rS(); sheds.push(g);
  }
  // jammed mine carts (S3)
  const carts = []; const rC = rng(31);
  for (let n = 0; n < 44; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [2.0, 1.1, 1.3], 0x4b5058, [0, 0.3, 0]);
    const lump = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), coalMat); lump.scale.set(1.5, 0.7, 1); lump.position.y = 1.45; g.add(lump);
    carts.push({ g, a: rC() * TAU, r: 6 + rC() * 30, d: rC() * 1.6, spin: (rC() - 0.5) * 2, stack: Math.floor(rC() * 3) });
  }

  // ---------------- the plan: buildings along the path of coal ----------------
  const halls = [];
  function hall(x, z, w, h, d, order) {
    const m = new THREE.Mesh(facadeGeo(w, h, d), WHITE); m.castShadow = m.receiveShadow = true;
    m.position.set(x, h / 2, z); scene.add(m); m.userData = { h, order, brick: false }; halls.push(m); return m;
  }
  const tip = hall(0, -24, 22, 14, 18, 0);
  const screen = hall(0, -52, 30, 24, 26, 1);
  const wash = hall(0, -100, 34, 40, 56, 2);
  const bunker = hall(0, -148, 26, 30, 22, 3);
  const boiler = hall(46, -62, 24, 18, 30, 1.5);
  const workshop = hall(-46, -58, 26, 12, 34, 1.5);
  const store = hall(-46, -112, 26, 16, 30, 2.5);
  const power = hall(46, -116, 24, 20, 28, 2.5);
  const engines = [hall(44, 0, 18, 16, 22, 0.4), hall(-44, 0, 18, 16, 22, 0.4)];
  // conveyor bridges between the halls (same skin)
  const bridges = [];
  function bridge(a, b, order) {
    const g = new THREE.Group(); scene.add(g);
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
    const m = new THREE.Mesh(facadeGeo(3.6, 3.2, len, 7), WHITE); m.castShadow = true;
    m.position.copy(A).add(B).multiplyScalar(0.5); m.lookAt(B); g.add(m);
    g.userData = { order, mesh: m }; bridges.push(g); return g;
  }
  bridge([0, 12, -33], [0, 20, -39], 0.5);
  bridge([0, 20, -65], [0, 34, -72], 1.5);
  bridge([0, 32, -128], [0, 26, -137], 2.5);
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.2, 72, 12), kit.mat(0x9e4a32)); chimney.position.set(58, 36, -78); chimney.castShadow = true; scene.add(chimney);
  // glowing path line (S4)
  const pathMat = new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.9, fog: false });
  const pathLine = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.3, 1), pathMat); pathLine.geometry.translate(0, 0, -0.5); pathLine.position.set(0, 0.25, -4); scene.add(pathLine);
  // coal cubes riding the path (S5 on)
  const coalPath = [[0, 1.5, -2], [0, 14.6, -18], [0, 14.6, -33], [0, 22.6, -39], [0, 24.6, -64], [0, 36.6, -72], [0, 40.6, -126], [0, 30.6, -137], [0, 30.6, -158], [0, 4, -172]].map(p => new THREE.Vector3(...p));
  const segL = []; let totL = 0; for (let k = 1; k < coalPath.length; k++) { const l = coalPath[k].distanceTo(coalPath[k - 1]); segL.push(l); totL += l; }
  const atPath = s => { s = ((s % totL) + totL) % totL; for (let k = 0; k < segL.length; k++) { if (s <= segL[k]) return coalPath[k].clone().lerp(coalPath[k + 1], s / segL[k]); s -= segL[k]; } return coalPath[coalPath.length - 1].clone(); };
  const cubes = []; for (let n = 0; n < 70; n++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0), coalMat); c.castShadow = true; scene.add(c); cubes.push(c); }

  // ---------------- the headframe ----------------
  const shaftHole = kit.box(scene, [7, 0.12, 7], 0x111114, [0, 0, 0]);
  const frame = new THREE.Group(); scene.add(frame);                 // centre frame + head (wobbles in S6)
  const HT = 50;
  for (const x of [-3, 3]) for (const z of [-3, 3]) kit.box(frame, [1.1, HT, 1.1], 0, [x, 0, z], { material: steelRed });
  for (let y = 6; y < HT; y += 6) {
    for (const z of [-3, 3]) kit.box(frame, [7.1, 0.7, 0.7], 0, [0, y, z], { material: steelRed });
    for (const x of [-3, 3]) kit.box(frame, [0.7, 0.7, 7.1], 0, [x, y, 0], { material: steelRed });
  }
  kit.box(frame, [12, 3.2, 9], 0, [0, HT, 0], { material: steelRed });          // head deck
  kit.box(frame, [12.4, 0.5, 9.4], 0, [0, HT + 3.2, 0], { material: steelDark });
  const wheels = [];
  for (const sx of [-1, 1]) for (const z of [-2.6, 2.6]) {
    const g = new THREE.Group(); g.position.set(sx * 2.6, HT + 6.9, z); frame.add(g);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.28, 6, 24), steelDark); rim.castShadow = true; g.add(rim);
    for (let k = 0; k < 4; k++) { const sp = kit.box(g, [6.3, 0.22, 0.22], 0, [0, 0, 0], { material: steelDark, center: true }); sp.rotation.z = k * Math.PI / 4; }
    kit.box(g, [0.9, 0.9, 0.9], 0x8e959c, [0, 0, 0], { center: true });
    kit.box(frame, [0.6, 3.8, 0.6], 0, [sx * 2.6, HT + 3.4, z], { material: steelDark });
    g.userData.sx = sx; wheels.push(g);
  }
  // cages running in the frame
  const cages = [-1.4, 1.4].map(z => { const g = new THREE.Group(); scene.add(g); kit.box(g, [2.6, 3.4, 2.4], 0x5a5f66, [0, 0, z]); kit.box(g, [1.6, 0.9, 1.4], 0x4b5058, [0, 1.2, z]); return g; });
  const cageRopes = [-1.4, 1.4].map(z => kit.rod(scene, [0, 0, z], [0, 1, z], 0.08, 0x222222));
  // the twin struts (legs) toward each engine house
  const legs = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); scene.add(g);
    for (const z of [-3.4, 3.4]) girder(g, [s * 30, 0, z], [s * 4.5, HT, z], 1.8, 1.2, steelRed);
    for (let k = 1; k < 6; k++) { const f = k / 6, x = lerp(s * 30, s * 4.5, f), y = HT * f; kit.box(g, [0.6, 0.6, 7.4], 0, [x, y, 0], { material: steelRed }); }
    for (let k = 0; k < 5; k++) { const f0 = k / 6, f1 = (k + 1) / 6; girder(g, [lerp(s * 30, s * 4.5, f0), HT * f0, -3.4], [lerp(s * 30, s * 4.5, f1), HT * f1, 3.4], 0.35, 0.35, steelRed); }
    g.userData.s = s; legs.push(g);
  }
  // hoist ropes from the wheels to the engine houses
  const ropes = [];
  for (const s of [-1, 1]) for (const z of [-2.6, 2.6]) ropes.push({ s, z, m: kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.12, 0x202024) });
  // pull arrows (S6)
  const arrowMat = kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.5 });
  const arrows = [-1, 1].map(s => { const g = new THREE.Group(); scene.add(g); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 8, 8), arrowMat); sh.rotation.z = Math.PI / 2; g.add(sh); const hd = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.2, 10), arrowMat); hd.rotation.z = -s * Math.PI / 2; hd.position.x = s * 5.4; g.add(hd); g.userData.s = s; return g; });
  // 55 m dimension rod
  const rod55 = kit.rod(scene, [13, 0, 7], [13, 59, 7], 0.35, 0xff4a2e, { emissive: 0xff4a2e, emissiveIntensity: 0.4, unique: true });

  // ---------------- escalator on the washery (S13) ----------------
  const esc = new THREE.Group(); scene.add(esc);
  const EA = new THREE.Vector3(21.5, 0, -66), EB = new THREE.Vector3(21.5, 24, -110);
  const escTube = girder(esc, EA.toArray(), EB.toArray(), 3.6, 3.0, orangeMat);
  escTube.rotation.order = 'XYZ';
  for (let k = 1; k < 4; k++) { const p = EA.clone().lerp(EB, k / 4); kit.box(esc, [1.0, p.y, 1.0], 0, [p.x, 0, p.z], { material: steelDark }); }
  kit.box(esc, [5, 4, 6], 0, [19.5, 22.4, -112], { material: orangeMat });      // entrance box at 24 m
  const riders = []; for (let n = 0; n < 9; n++) { const p = kit.person(scene, [0, 0, 0], 0.9); riders.push(p); }
  const escDir = EB.clone().sub(EA).normalize();
  const escNormal = new THREE.Vector3(0, 1, 0).cross(escDir).cross(escDir).multiplyScalar(-1).normalize();   // "up" off the tube

  // ---------------- depth diorama (S1) ----------------
  const DX = -700;
  const dio = new THREE.Group(); scene.add(dio);
  {
    const strata = [0xc9a77c, 0xa98663, 0x8c7058, 0x9c9488, 0x7d6a5a, 0xb09272, 0x6f6458];
    let y = 0, n = 0;
    const seams = [16, 70, 128];
    while (y < 210) {
      const h = 9 + ((n * 37) % 13);
      kit.box(dio, [96, h, 22], strata[n % strata.length], [DX, y, -11]);
      y += h; n++;
    }
    for (const sy of seams) kit.box(dio, [96.4, 4, 22.4], 0x18181b, [DX, sy, -11]);
    kit.box(dio, [96.6, 2.2, 22.6], P.grass, [DX, 209, -11]);
    kit.box(dio, [7, 196, 1], 0x101013, [DX, 14, 0.2]);                   // shaft slot
    for (let k = 0; k < 12; k++) kit.box(dio, [7.4, 0.4, 1.4], 0x8f3426, [DX, 14 + k * 16.4, 0.3]);
    // little tower + sheds on top
    for (const x of [-2.5, 2.5]) kit.rod(dio, [DX + x, 211, 0], [DX + x * 0.4, 223, 0], 0.3, 0x34363b);
    kit.box(dio, [8, 4, 6], 0x8a7a64, [DX + 12, 211, -6]); kit.box(dio, [6, 3, 5], 0x6f7f86, [DX - 12, 211, -8]);
    // miners and carts in the bottom seam
    for (let k = 0; k < 7; k++) kit.person(dio, [DX - 34 + k * 9 + (k > 3 ? 8 : 0), 16, 1.6], 1.4);
    for (let k = 0; k < 4; k++) kit.box(dio, [2.6, 1.6, 1.8], 0x4b5058, [DX + 10 + k * 5, 16, 2.0]);
  }
  const dioCage = kit.box(dio, [4.6, 5, 1.6], 0xd9d4cb, [DX, 0, 0.9]);
  const rod640 = kit.rod(dio, [DX + 40, 16, 2], [DX + 40, 209, 2], 0.6, 0xff4a2e, { emissive: 0xff4a2e, emissiveIntensity: 0.4, unique: true });

  // ---------------- Gus gag: the art critic ----------------
  const PL = new THREE.Vector3(14, 0, 34);
  const gallery = new THREE.Group(); scene.add(gallery);
  kit.box(gallery, [2.2, 2.4, 2.2], 0xf7f5f0, [PL.x, 0, PL.z]);
  const lump = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), coalMat); lump.scale.set(1.2, 0.9, 1); lump.position.set(PL.x, 3.05, PL.z); lump.castShadow = true; gallery.add(lump);
  for (const [dx, dz] of [[-2.6, -2.6], [2.6, -2.6], [2.6, 2.6]]) { kit.box(gallery, [0.18, 1.1, 0.18], 0xc9a227, [PL.x + dx, 0, PL.z + dz]); kit.box(gallery, [0.4, 0.1, 0.4], 0xc9a227, [PL.x + dx, 0, PL.z + dz]); }
    kit.rod(gallery, [PL.x + 2.6, 1.0, PL.z - 2.6], [PL.x + 2.6, 1.0, PL.z + 2.6], 0.05, 0xb3263a);
  const stars = []; for (let k = 0; k < 5; k++) { const s = starMesh(0.45, goldMat); scene.add(s); stars.push(s); }
  const gus = kit.pigeon(scene, 1.3);
  const gusBub = kit.bubble(scene, 'Five stars!', [0, 0, 0], 1.0);
  const gusTop = kit.pigeon(scene, 3.0);
  const GT = new THREE.Vector3(6, 0, 40);
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1.8);

  // ---------------- labels (HUD-placed in the upper frame) ----------------
  const L = (txt, h = 3.0, color) => { const s = kit.label(scene, txt, [0, 0, 0], h, color ? { color } : {}); s.visible = false; return s; };
  const lblBig = L('BIGGEST MINE', 4.2), lblGal = L('ART GALLERY?', 4.2, '#ffd27a');
  const lbl640 = L('640 m', 4.76), lbl12k = L('12,000 t / DAY', 4.2), lbl34 = L('3-4× A NORMAL MINE', 3.64);
  const lblSteps = ['TIPPED', 'SORTED', 'WASHED', 'TRAINS'].map(s => L(s, 4.2));
  const lbl55 = L('55 m', 4.76), lblPull = L('PULL!', 4.2, '#ff8a70'), lblLegs = L('TWIN LEGS', 4.2);
  const lbl65 = L('6.5 m WHEELS', 4.2), lblKit = L('STEEL + BRICK', 4.2), lblCube = L('PLAIN CUBES', 3.64);
  const lblArt = L('MOST BEAUTIFUL MINE?', 3.64, '#ffd27a');
  const lbl86 = L('1986', 5.04), lbl01 = L('2001 · WORLD HERITAGE', 3.5);
  const lbl24 = L('24 m', 4.76), title = L('ZOLLVEREIN SHAFT XII', 4.06), sub = L('Essen · 1932', 2.8);
  const huds = [];   // [label, a, b, ndcY]
  const hud = (o, a, b, y = 0.55, x = 0) => huds.push({ o, a, b, y, x });

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showAt = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };

  // ---------------- timeline ----------------
  const wTipped = tw(/tipped/i, 5, T0(5) + 0.9), wSorted = tw(/sorted/i, 5, T0(5) + 1.5), wWashed = tw(/washed/i, 5, T0(5) + 2.1), wTrains = tw(/trains/i, 5, T0(5) + 3.2);
  const w12 = tw(/12|twelve/i, 3, T0(3) + 1.2), w34 = tw(/three|^3/i, 3, T0(3) + 2.8);
  const w55 = tw(/55|fifty/i, 6, T0(6) + 1.0), wPull = tw(/yanked/i, 6, T0(6) + 2.6);
  const w65 = tw(/^6|six/i, 8, T0(8) + 0.6), wKit = tw(/steel/i, 9, T0(9) + 3.6), wCube = tw(/cubes/i, 9, T0(9) + 5.2);
  const w86 = tw(/1986|nineteen/i, 12, T0(12) + 1.2), w01 = tw(/2001|two/i, 12, T0(12) + 3.0), w24 = tw(/24|twenty/i, 13, T0(13) + 4.6);
  const wStars = tw(/stars/i, 11, T0(11) + 4.0);
  hud(lblBig, 0.3, T1(0), 0.64); hud(lblGal, tw(/gallery/i, 0, T0(0) + 3.4) - 0.2, T0(1), 0.36);
  hud(lbl640, tw(/^640|six/i, 1, T0(1) + 0.5), T0(2), 0.55, -0.25);
  hud(lbl12k, w12, T0(4), 0.64); hud(lbl34, w34, T0(4), 0.36);
  [wTipped, wSorted, wWashed, wTrains].forEach((w, k) => hud(lblSteps[k], w - 0.1, k < 3 ? [wSorted, wWashed, wTrains][k] - 0.1 : T0(6), 0.58));
  hud(lbl55, w55, T0(7), 0.64, 0.3); hud(lblPull, wPull, T0(7), 0.36, 0.3); hud(lblLegs, T0(7) + 0.9, T0(8), 0.6);
  hud(lbl65, w65, T0(9), 0.6); hud(lblKit, wKit - 0.1, T0(10), 0.64); hud(lblCube, wCube - 0.1, T0(10), 0.36);
  hud(lblArt, tw(/beautiful/i, 10, T0(10) + 2.4) - 0.2, T0(11), 0.6);
  hud(lbl86, w86, T0(13), 0.64); hud(lbl01, w01, T0(13), 0.36);
  hud(lbl24, w24, T0(14), 0.6, -0.3);
  hud(title, T0(14) + 0.3, T0(15), 0.64); hud(sub, T0(14) + 0.8, T0(15), 0.38);

  on(t => {
    setGolden(prog(t, T0(14) - 0.2, 1.4));
    // traffic + trains
    trains.forEach(o => o.ws.forEach((w, n) => { const x = -350 + (((n * 10 + t * o.v) % 700) + 700) % 700; w.position.set(x, 0, o.z); }));
    yardTrain.forEach((w, n) => w.position.set(-120 + n * 10 + ((t * 3) % 40), 0, -176));
    cars.forEach(o => { const d = o.lane ? 1 : -1, x = -340 + (((o.x0 + t * 13 * d) % 680) + 680) % 680; o.c.position.set(x, 0, o.lane ? 97 : 103); o.c.rotation.y = d > 0 ? 0 : Math.PI; });
    visitors.forEach((o, n) => { const x = -62 + (((o.x0 + 62) + t * o.v) % 124 + 124) % 124; o.p.position.set(x, Math.abs(Math.sin(t * 7 + n)) * 0.08, o.z); o.p.visible = (t >= T0(9) || t < T0(2)) && !(t >= T0(15) && o.z > 28) && !(t >= T0(11) && t < T0(12) && o.z > 26 && Math.abs(x - PL.x) < 14); });

    // diorama (S1 only)
    dio.visible = t >= T0(1) - 0.05 && t < T0(2);
    if (dio.visible) { const u = clamp((t - T0(1)) / D(1)); dioCage.position.y = lerp(206, 16.5, ease.inOut(u)); kit.growRod(rod640, prog(t, T0(1) + 0.3, 1.2, ease.out)); }

    // naive tower + sheds
    const naiveOn = t >= T0(2) && t < T0(6) + 1.0;
    lattice.visible = naiveOn;
    if (naiveOn) {
      const g = prog(t, T0(2), 1.0, ease.out), sink = prog(t, T0(6) + 0.1, 0.9, ease.in);
      lattice.scale.set(1, Math.max(0.001, g * (1 - sink)), 1);
      lattice.userData.wheel.rotation.z = t * 3;
    }
    sheds.forEach((g, n) => {
      const a = T0(2) + 1.2 + g.userData.k * 2.6, k = prog(t, a, 0.4, ease.back);
      const fly = prog(t, T0(4) + 0.2 + g.userData.k * 0.8, 1.1, ease.in);
      g.visible = t >= a && fly < 0.99;
      g.scale.setScalar(Math.max(0.001, k));
      g.position.y = fly * 140; g.rotation.x = fly * 2.5 * (n % 2 ? 1 : -1);
    });
    carts.forEach((c, n) => {
      const a = T0(3) + 0.1 + c.d, k = clamp((t - a) / 2.4);
      const fly = prog(t, T0(4) + 0.1 + (n % 7) * 0.1, 1.0, ease.in);
      c.g.visible = t >= a && fly < 0.99;
      if (!c.g.visible) return;
      const r = 4 + c.r * ease.out(k);
      c.g.position.set(Math.cos(c.a) * r, c.stack * 1.5 * ease.out(clamp((k - 0.6) / 0.4)) + Math.abs(Math.sin(t * 9 + n)) * 0.15 + fly * 120, Math.sin(c.a) * r - 6);
      c.g.rotation.set(fly * 3, -c.a + c.spin * k, Math.sin(t * 6 + n) * 0.06);
    });

    // the plan: path line + halls
    pathLine.visible = t >= T0(4) + 0.6 && t < T0(6);
    pathLine.scale.z = 170 * prog(t, T0(4) + 0.6, 1.4, ease.out);
    pathMat.opacity = 0.6 + 0.3 * Math.sin(t * 8);
    const hallStart = T0(4) + 1.4;
    const brickAt = o => T0(9) + 1.0 + o * 0.9;
    halls.forEach(m => {
      const o = m.userData.order, isEng = engines.includes(m);
      const a = isEng ? T0(6) + 2.0 + (m === engines[0] ? 0 : 0.2) : hallStart + o * 0.55;
      const k = prog(t, a, 0.6, ease.back);
      m.visible = t >= a;
      m.scale.set(1, Math.max(0.001, k), 1); m.position.y = m.userData.h * k / 2;
      const b = t >= brickAt(o);
      if (b !== m.userData.brick) { m.material = b ? BRICK : WHITE; m.userData.brick = b; }
      if (b && t < brickAt(o) + 0.4) { const s = 1 + 0.06 * Math.sin(prog(t, brickAt(o), 0.4) * Math.PI); m.scale.set(s, k * s, s); }
    });
    bridges.forEach(g => { const o = g.userData.order; g.visible = t >= hallStart + o * 0.55 + 0.3; g.userData.mesh.material = t >= brickAt(o) ? BRICK : WHITE; });
    chimney.visible = t >= hallStart + 1.0; chimney.scale.y = Math.max(0.001, prog(t, hallStart + 1.0, 0.8, ease.out)); chimney.position.y = 36 * chimney.scale.y;
    chimney.material.color.setHex(t >= brickAt(1.5) ? 0x9e4a32 : 0xe9e4da);

    // coal flow
    const running = t >= T0(5) && t < T0(12) + 1.6;
    const flowSpeed = 26 * (t < T0(12) + 0.6 ? 1 : 1 - prog(t, T0(12) + 0.6, 1.0));
    cubes.forEach((c, n) => {
      c.visible = running;
      if (!running) return;
      const s = n / cubes.length * totL + (t - T0(5)) * flowSpeed;
      c.position.copy(atPath(s)); c.rotation.set(t * 2 + n, t + n, 0);
    });

    // headframe
    const fr = prog(t, T0(6) + 0.1, 1.2, ease.out);
    frame.visible = t >= T0(6) + 0.1;
    frame.scale.set(1, Math.max(0.001, fr), 1);
    const pull = t >= T0(6) + 2.2 && t < T0(7) + 1.4 ? Math.sin((t - T0(6)) * 6.5) * 0.035 * (1 - prog(t, T0(7) + 0.3, 1.1)) : 0;
    frame.rotation.z = pull;
    legs.forEach(g => { const k = prog(t, T0(7) + 0.2 + (g.userData.s > 0 ? 0 : 0.25), 0.9, ease.out); g.visible = k > 0.001; g.scale.set(Math.max(0.001, k), Math.max(0.001, k), 1); });
    const spinV = t < T0(12) + 0.6 ? 2.2 : 2.2 * (1 - prog(t, T0(12) + 0.6, 2.2, ease.out));
    const spinA = t < T0(12) + 0.6 ? (t - T0(6)) * 2.2 : (T0(12) + 0.6 - T0(6)) * 2.2 + 2.2 * Math.min(2.2, t - T0(12) - 0.6) * 0.5;
    void spinV;
    wheels.forEach(g => (g.rotation.z = spinA * g.userData.sx * (g.position.z > 0 ? 1 : -1)));
    const engOn = t >= T0(6) + 2.0;
    ropes.forEach(r => {
      r.m.visible = engOn && frame.visible;
      if (!r.m.visible) return;
      const top = new THREE.Vector3(r.s * (2.6 + 3.25 * 0.7), HT + 6.9 + 2.3, r.z).applyAxisAngle(new THREE.Vector3(0, 0, 1), pull);
      const end = new THREE.Vector3(r.s * 35, 14.5, r.z * 0.8);
      r.m.position.copy(top); r.m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(top).normalize()); r.m.scale.y = top.distanceTo(end);
    });
    const cagePhase = Math.min(t, T0(12) + 1.4) - T0(6);
    cages.forEach((g, n) => {
      g.visible = t >= T0(8) - 0.2;
      const y = 22 + 20 * Math.sin(cagePhase * 0.9 + n * Math.PI);
      g.position.set(0, y, 0);
      const rp = cageRopes[n]; rp.visible = g.visible; rp.position.set(0, y + 3.4, n ? 1.4 : -1.4); rp.scale.y = Math.max(0.01, HT + 4 - y - 3.4);
    });
    arrows.forEach(g => { g.visible = t >= wPull && t < T0(7) + 0.6; const s = g.userData.s; g.position.set(s * (18 + 2 * Math.sin(t * 10)), 36, 6); });
    kit.growRod(rod55, t >= w55 - 0.3 && t < T0(7) ? prog(t, w55 - 0.3, 0.6, ease.out) : 0);

    // escalator
    const ek = prog(t, T0(13) + 0.4, 1.6, ease.out);
    esc.visible = t >= T0(13) + 0.4;
    escTube.scale.y = Math.max(0.001, escTube.userData.len * ek);
    esc.children.forEach(o => { if (o !== escTube) o.visible = ek > 0.95; });
    orangeMat.emissiveIntensity = t >= T0(13) ? 0.25 + 0.35 * prog(t, T0(13) + 1.6, 0.8) + 0.08 * Math.sin(t * 6) : 0;
    riders.forEach((p, n) => {
      p.visible = t >= T0(13) + 2.0;
      const f = ((t - T0(13) - 2.0) * 0.09 + n / riders.length) % 1;
      p.position.copy(EA).lerp(EB, f).addScaledVector(escNormal, 1.5).add(new THREE.Vector3(0, -0.9, 0));
    });

    // Gus gag: art critic at the plinth
    const g0 = T0(11), inGag = t >= g0 && t < T0(12);
    gus.visible = inGag;
    if (inGag) {
      const k = prog(t, g0, 1.3, ease.out);
      const land = new THREE.Vector3(PL.x - 2.0, 0, PL.z + 1.2);
      const strut = t > g0 + 1.3 ? clamp((t - g0 - 1.3) / 1.6) : 0;           // waddles around the front
      const a = lerp(0.95, 0.35, ease.inOut(strut));
      gus.position.set(lerp(PL.x - 14, PL.x + Math.cos(Math.PI + a) * 2.0, k), lerp(9, 0, k) + (k > 0.98 ? Math.abs(Math.sin(t * 9)) * 0.12 * (strut < 1 ? 1 : 0) : 0), lerp(PL.z - 6, PL.z - Math.sin(Math.PI + a) * 2.0 + 0.6, k));
      void land;
      // face the lump, lean in to inspect, nod
      const dx = PL.x - gus.position.x, dz = PL.z - gus.position.z;
      gus.rotation.y = Math.atan2(-dz, dx) + (k < 0.98 ? 0.4 : 0);
      const inspect = t > g0 + 2.9 ? Math.sin((t - g0 - 2.9) * 3.5) : 0;
      gus.rotation.z = t > g0 + 2.9 && t < wStars - 0.1 ? 0.25 + 0.15 * inspect : (t >= wStars - 0.1 ? -0.1 * Math.max(0, Math.sin((t - wStars) * 8)) : 0);
      gus.userData.flap(t, k < 0.98 || (t > wStars && t < wStars + 0.5));
      gus.position.y = Math.max(0, gus.position.y);
    }
    showAt(gusBub, t, g0 + 2.9, T0(12));
    if (gusBub.visible) gusBub.position.set(gus.position.x, 1.5, gus.position.z);
    stars.forEach((s, n) => {
      const a = wStars + n * 0.18; s.visible = inGag && t >= a;
      if (!s.visible) return;
      const k = prog(t, a, 0.45, ease.back);
      s.scale.setScalar(Math.max(0.001, k));
      s.position.set(PL.x + (n - 2) * 1.15, 5.0 + Math.sin(n / 4 * Math.PI) * 0.6 + Math.sin(t * 4 + n) * 0.08, PL.z);
      s.rotation.set(0, t * 2.5 + n, 0);
    });

    gallery.visible = t < T0(14) + 1.0;
    // final Gus
    gusTop.visible = t >= T0(14) + 1.2;
    if (gusTop.visible) {
      const k = prog(t, T0(14) + 1.2, 1.6, ease.out);
      gusTop.position.set(GT.x + lerp(-20, 0, k), lerp(14, 0, k) + (k > 0.98 ? Math.abs(Math.sin(t * 6)) * 0.12 : 0), GT.z + lerp(-14, 0, k));
      const aC = lerp(1.6, 0.25, clamp((t - T0(15)) / 6));
      gusTop.rotation.y = (t < T0(15) ? lerp(0.6, 0.25, k) : aC - Math.PI / 2 + 0.8) + (k > 0.98 ? Math.sin(t * 2.2) * 0.12 : 0);
      gusTop.userData.flap(t, k < 0.98 || (t > T0(15) + 0.1 && t < T0(15) + 0.9) || (t > T0(15) + 1.8 && t < T0(15) + 2.4));
    }
    showAt(nextB, t, T0(15) + 0.4, 1e9);

    // HUD labels on/off
    huds.forEach(h => showAt(h.o, t, h.a, h.b));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const dioFn = (t, u) => { const y = lerp(232, 22, ease.inOut(u)); return { pos: [DX + 10, y, 40], look: [DX - 2, y - 9, 0] }; };
  const gusFn = (t, u) => { const th = lerp(-0.55, 0.35, u), d = lerp(7.5, 6.0, u); return { pos: [PL.x - 1 + Math.sin(th) * d, 1.7, PL.z + 1 + Math.cos(th) * d], look: [PL.x - 1.2, 3.6, PL.z] }; };
  const ctaFn = (t, u) => {
    const d = lerp(22, 17, u), a = lerp(1.6, 0.25, u), c = new THREE.Vector3(GT.x, 1.8, GT.z);
    return { pos: [c.x + Math.sin(a) * d, c.y + 0.6, c.z + Math.cos(a) * d], look: [c.x, c.y + 0.31 * d, c.z] };
  };
  dir.follow(0, (t, u) => { const x = lerp(-150, 20, u); return { pos: [x, 2.6 + 0.25 * Math.sin(t * 9), 78], look: [x + 24, 1.4, 77.5] }; })                                                // S0 hook: between coal trains
    .follow(T0(1), dioFn)                                                                                                                                          // S1 dive 640 m
    .add({ t0: T0(2), orbit: { center: [0, 0, -4], radius: 44, radius2: 32, height: 20, height2: 12, a0: 0.2, a1: 1.5, lookY: 14 }, push: 0 })                      // S2 naive
    .add({ t0: T0(3), from: { pos: [46, 30, 30], look: [0, 2, -8] }, to: { pos: [8, 20, 44], look: [-4, 2, -10] }, push: 0.05 })                                            // S3 jam
    .add({ t0: T0(4), from: { pos: [80, 70, 46], look: [0, 6, -60] }, to: { pos: [62, 86, -6], look: [0, 6, -92] }, push: 0.05 })                                           // S4 plan
    .follow(T0(5), (t, u) => { const z = lerp(12, -172, u); return { pos: [52, 46, z], look: [0, 16, z - 50] }; })                                                    // S5 path of coal
    .add({ t0: T0(6), from: { pos: [20, 3, 30], look: [0, 10, 0] }, to: { pos: [34, 30, 62], look: [0, 46, 0] }, fov: 56, push: 0.04 })                                // S6 55 m + pull
    .add({ t0: T0(7), from: { pos: [-40, 8, 40], look: [0, 26, 0] }, to: { pos: [30, 20, 44], look: [0, 30, 0] }, push: 0.06 })                                         // S7 legs
    .add({ t0: T0(8), orbit: { center: [0, 52, 0], radius: 20, radius2: 15, height: 7, height2: 3, a0: -0.7, a1: 0.5, lookY: 3 }, push: 0 })                           // S8 wheels
    .follow(T0(9), (t, u) => { const z = lerp(-8, -138, u); return { pos: [30, 44, z], look: [0, 20, z - 40] }; })                                            // S9 brick kit
    .add({ t0: T0(10), orbit: { center: [0, 0, -30], radius: 78, radius2: 64, height: 30, height2: 40, a0: 1.3, a1: 0.25, lookY: 24 }, push: 0 })                  // S10 beauty
    .follow(T0(11), gusFn)                                                                                                                                         // S11 Gus critic
    .add({ t0: T0(12), from: { pos: [44, 5, 16], look: [16, 24, 0] }, to: { pos: [20, 34, 16], look: [0, 54, 0] }, push: 0.04 })                                        // S12 1986/2001
    .add({ t0: T0(13), from: { pos: [56, 5, -58], look: [21, 10, -86] }, to: { pos: [50, 30, -82], look: [21, 24, -108] }, push: 0.05 })                                 // S13 escalator
    .add({ t0: T0(14), from: { pos: [50, 3, 44], look: [0, 22, 0] }, to: { pos: [28, 40, 74], look: [0, 38, -10] }, push: 0.04 })                                      // S14 reveal
    .follow(T0(15), ctaFn);                                                                                                                                        // S15 Gus CTA
  dir.punch([w12, w34, w55, wPull, w65, wKit, wStars, w86, w01, w24, T0(4) + 0.1, T0(14) + 0.3].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.3, T0(1) + 0.5, T0(2) + 1.3, w12, wTipped, wSorted, wWashed, wTrains, w55, T0(7) + 0.9, w65, wKit, T0(11) + 2.9, w86, w01, w24, T0(14) + 0.3, T0(15) + 0.4].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(6) + 1.2, type: 'thud' }, { t: T0(7) + 1.1, type: 'thud' }, { t: wStars, type: 'ding' }, { t: wStars + 0.72, type: 'ding' }, { t: T0(13) + 2.0, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  // HUD placement: labels ride in front of the camera in the upper frame; Next? sits beside final Gus's head.
  const fwd = new THREE.Vector3(), up = new THREE.Vector3(), right = new THREE.Vector3();
  const placeHud = t => {
    dir.apply(t); camera.updateMatrixWorld(); camera.getWorldDirection(fwd);
    up.setFromMatrixColumn(camera.matrixWorld, 1); right.setFromMatrixColumn(camera.matrixWorld, 0);
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), tanV = tanH * 16 / 9, Dd = 40;
    huds.forEach(h => { if (!h.o.visible) return; h.o.position.copy(camera.position).addScaledVector(fwd, Dd).addScaledVector(up, h.y * Dd * tanV).addScaledVector(right, h.x * Dd * tanH); });
    if (nextB.visible) nextB.position.copy(gusTop.position).add(new THREE.Vector3(0, 3.5, 0)).addScaledVector(right, 2.6);
    if (gusBub.visible) gusBub.position.copy(gus.position).add(new THREE.Vector3(0, 1.6, 0)).addScaledVector(right, 1.1);
  };
  return { director: dir, update: t => { updaters.forEach(f => f(t)); placeHud(t); }, sfx };
}
