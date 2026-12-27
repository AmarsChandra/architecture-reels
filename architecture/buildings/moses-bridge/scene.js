// Moses Bridge (Fort de Roovere, Halsteren) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, screenPlace, toScreen, inst, slab, flat, area, rampart } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wt = (re, i, d = 1) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.05 && re.test(w.w)); return w ? w.s : T0(i) + d; };
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _c = new THREE.Color();

  // ---------------- dimensions (metres) ----------------
  const WL = 0, G = 0.8, F = -2.5, DK = -1.3;            // water line, ground, moat floor, bridge deck
  const ZI = -12, ZO = 12.52, ZFE = -19, ZOE = 20;        // moat inner/outer edge at the bridge, bridge ends
  const HW = 0.6, WT = 0.2;                                // half inner width (1.2 m walkway), wall thickness
  const wallTop = z => (z < ZI || z > ZO ? G : WL + 0.05);
  const walkY = z => { const a = Math.abs(z); return a < 8 ? DK : a < 17 ? lerp(DK, G, (a - 8) / 9) : G; };

  // ---------------- materials ----------------
  const grassM = kit.mat(0x8fc46e, { unique: true }); grassM.side = THREE.DoubleSide;
  const bankM = kit.mat(0x9ccf7a, { unique: true }); bankM.side = THREE.DoubleSide;
  const floorM = kit.mat(0xa2a46a, { unique: true });
  const waterM = kit.mat(P.water, { roughness: 0.3, metalness: 0.1, unique: true, transparent: true, opacity: 1 });
  const ditchM = kit.mat(0x5fa6c6, { roughness: 0.3, metalness: 0.1, unique: true });
  const deckM = kit.mat(0x6b4a32, { unique: true });
  const wallM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, transparent: true, opacity: 1 });

  // ---------------- land ----------------
  // fort footprint (earth island) with a notch where the bridge enters
  const fortPoly = [[0.8, ZI], [18, ZI], [22, -2], [40, 18], [54, -6], [52, -60], [-52, -60], [-54, -6], [-40, 18], [-22, -2], [-18, ZI], [-0.8, ZI], [-0.8, ZFE], [0.8, ZFE]];
  slab(scene, fortPoly, F, G, bankM);
  // outer land (counterscarp + fields) with the bridge notch
  const outerPoly = [[-400, -60], [-80, -60], [-80, -10], [-40, 38], [-0.8, ZO], [-0.8, ZOE], [0.8, ZOE], [0.8, ZO], [40, 38], [80, -10], [80, -60], [400, -60], [400, 400], [-400, 400]];
  slab(scene, outerPoly, F, G, grassM);
  kit.box(scene, [800, G - F, 340], 0x8fc46e, [0, F, -230], { material: grassM });        // land behind the fort
  kit.box(scene, [1.6, G - F, 380], 0, [0, F, ZOE + 190], { material: grassM });          // path strip beyond the bridge
  kit.box(scene, [1.6, G - F, 200], 0, [0, F, ZFE - 100], { material: bankM });
  const floor = flat(scene, [[-90, -70], [90, -70], [90, 45], [-90, 45]], F, floorM);
  void floor;
  // notch fillers (until the trench is cut)
  const fillA = kit.box(scene, [1.6, G - F, ZI - ZFE], 0, [0, F, (ZI + ZFE) / 2], { material: bankM });
  const fillB = kit.box(scene, [1.6, G - F, ZOE - ZO], 0, [0, F, (ZO + ZOE) / 2], { material: grassM });

  // water: two halves split by the bridge line, a strip over the line (before the cut), lower ditches beyond the dams
  const waterR = [[0.8, ZI], [18, ZI], [22, -2], [40, 18], [54, -6], [52.93, -35], [80, -35], [80, -10], [40, 38], [0.8, ZO]];
  const waterL = waterR.map(([x, z]) => [-x, z]).reverse();
  const waters = [flat(scene, waterR, 0, waterM), flat(scene, waterL, 0, waterM)];
  const strip = kit.box(scene, [1.6, 0.02, ZO - ZI], 0, [0, -0.01, (ZI + ZO) / 2], { material: waterM, center: true });
  strip.castShadow = false;
  flat(scene, [[52.93, -35], [80, -35], [80, -60], [52, -60]], -1.0, ditchM);
  flat(scene, [[-52.93, -35], [-80, -35], [-80, -60], [-52, -60]], -1.0, ditchM);
  let level = 0;
  const setLevel = y => { level = y; waters.forEach(w => (w.position.y = y)); strip.position.y = y - 0.01; };

  // ramparts along the fort front (inward side), gap where the path enters
  const sgn = Math.sign(area(fortPoly));
  const rampProfile = [[2, 0], [12, 0], [9, 3.4], [5, 3.4]];
  const rampEdges = [[[52, -60], [54, -6]], [[54, -6], [40, 18]], [[40, 18], [22, -2]], [[22, -2], [18, ZI]], [[18, ZI], [4, ZI]],
    [[-4, ZI], [-18, ZI]], [[-18, ZI], [-22, -2]], [[-22, -2], [-40, 18]], [[-40, 18], [-54, -6]], [[-54, -6], [-52, -60]]];
  rampEdges.forEach(([A, B], k) => {
    const d = [B[0] - A[0], B[1] - A[1]], L = Math.hypot(...d);
    // inward normal from polygon winding (edges here run against polygon order)
    const n = sgn > 0 ? [d[1] / L, -d[0] / L] : [-d[1] / L, d[0] / L];
    rampart(scene, A, B, n, rampProfile, G - 0.01, grassM, k === 4 || k === 5 ? 0.5 : 3);
  });
  // outer bank: low reeds, fence and path along the counterscarp
  const pip = (pts, x, z) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, zi] = pts[i], [xj, zj] = pts[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  const outerEdge = [[-80, -10], [-40, 38], [0, ZO], [40, 38], [80, -10]];
  const innerEdge = [[-52, -35], [-54, -6], [-40, 18], [-22, -2], [-18, ZI], [18, ZI], [22, -2], [40, 18], [54, -6], [52, -35]];
  const along = (poly, step, f) => { for (let i = 0; i < poly.length - 1; i++) { const [ax, az] = poly[i], [bx, bz] = poly[i + 1], L = Math.hypot(bx - ax, bz - az); for (let s = 0; s < L; s += step) f(ax + (bx - ax) * s / L, az + (bz - az) * s / L, (bx - ax) / L, (bz - az) / L); } };

  // fence posts + rail on the outer bank
  const postGeo = new THREE.BoxGeometry(0.14, 1.1, 0.14), postM = kit.mat(0x4a3a2c);
  const fencePts = []; along(outerEdge, 1.6, (x, z, dx, dz) => { if (Math.abs(x) > 3) fencePts.push([x - dz * 2.2, z + dx * 2.2]); });
  const posts = inst(scene, postGeo, postM, fencePts.length);
  fencePts.forEach(([x, z], i) => { _m4.makeTranslation(x, G + 0.55, z); posts.setMatrixAt(i, _m4); });
  for (let i = 0; i < outerEdge.length - 1; i++) {
    const [ax, az] = outerEdge[i], [bx, bz] = outerEdge[i + 1], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
    const ox = -dz * 2.2, oz = dx * 2.2;
    const s0 = i === 2 ? 3 : 0, s1 = i === 1 ? L - 3 : L;
    kit.rod(scene, [ax + dx * s0 + ox, G + 0.95, az + dz * s0 + oz], [ax + dx * s1 + ox, G + 0.95, az + dz * s1 + oz], 0.05, 0x4a3a2c);
  }

  // reeds along the water edges
  const reeds = [], rR = rng(21), reedM = kit.mat(0x7fa64a), reedTop = kit.mat(0x8a6a3a);
  const addReed = (x, z) => {
    if (Math.abs(x) < 3.5) return;
    const g = new THREE.Group(); g.position.set(x, F, z); scene.add(g);
    for (let k = 0; k < 5; k++) {
      const h = 3.6 + rR() * 1.4, b = kit.box(g, [0.07, h, 0.07], 0, [(rR() - 0.5) * 0.8, 0, (rR() - 0.5) * 0.8], { material: reedM });
      b.rotation.z = (rR() - 0.5) * 0.3; b.castShadow = false;
      const tp = kit.box(g, [0.13, 0.4, 0.13], 0, [b.position.x, h - 0.1, b.position.z], { material: reedTop }); tp.castShadow = false;
    }
    reeds.push({ g, ph: rR() * 6 });
  };
  along(outerEdge, 2.2, (x, z, dx, dz) => rR() < 0.8 && addReed(x + dz * 1.0, z - dx * 1.0));
  along(innerEdge, 2.6, (x, z, dx, dz) => rR() < 0.7 && addReed(x - dz * 1.2 * sgn, z + dx * 1.2 * sgn));

  // trees: wooded fort, trees on the outer side
  const trees = [], rTr = rng(8);
  for (let n = 0; n < 900 && trees.length < 120; n++) {
    const x = -60 + rTr() * 120, z = -60 + rTr() * 50;
    if (!pip(fortPoly, x, z) || Math.abs(x) < 6) continue;
    if (z > -16 && Math.abs(x) < 16) continue;
    trees.push(kit.tree(scene, [x, G + (rTr() < 0.5 ? 3.4 : 0), z], 1.4 + rTr() * 1.3));
  }
  for (let n = 0; n < 900 && trees.length < 200; n++) {
    const x = -150 + rTr() * 300, z = -60 + rTr() * 140;
    if (pip(outerPoly, x, z) === false) continue;
    const zEdge = Math.abs(x) < 40 ? ZO + Math.abs(x) * 0.637 : Math.abs(x) < 80 ? 38 - (Math.abs(x) - 40) * 1.2 : -1e9;
    if (Math.abs(x) <= 82 && z < zEdge + 7) continue;
    if (Math.abs(x) < 9 && z < 80) continue;
    if (z > 30 && z < 70 && Math.abs(x) < 60) continue;     // keep the field in front of the fort open
    trees.push(kit.tree(scene, [x, G, z], 1.3 + rTr() * 1.2));
  }

  // moat-floor bushes (only while the moat is dry)
  const bushes = new THREE.Group(); scene.add(bushes); const rB = rng(31);
  const bushM = kit.mat(0x6b8f3e), bushM2 = kit.mat(0x8a8a46);
  for (let n = 0; n < 600 && bushes.children.length < 110; n++) {
    const x = -78 + rB() * 156, z = -34 + rB() * 70;
    if (!pip(waterR, x, z) && !pip(waterL, x, z)) continue;
    if (Math.abs(x) < 2) continue;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7 + rB() * 0.9, 0), rB() < 0.5 ? bushM : bushM2);
    m.position.set(x, F + 0.4, z); m.scale.y = 0.7; m.castShadow = true; bushes.add(m);
  }
  bushes.visible = false;
  // grass tufts so the banks are never flat
  const tuftPos = [], rG = rng(77);
  while (tuftPos.length < 6000) {
    const x = -90 + rG() * 180, z = -60 + rG() * 150;
    if (pip(waterR, x, z) || pip(waterL, x, z)) continue;
    if (Math.abs(x) > 52 && Math.abs(x) < 81 && z < -34) continue;      // ditches beyond the dams
    if (Math.abs(x) < 1.1 && z > ZFE - 3 && z < ZOE + 3) continue;
    tuftPos.push([x, z, 0.35 + rG() * 0.45, rG()]);
  }
  const tufts = inst(scene, new THREE.ConeGeometry(0.22, 0.7, 4), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), tuftPos.length, false);
  tuftPos.forEach(([x, z, sc, c], i) => { _m4.compose(V3(x, G + 0.3 * sc, z), _q.identity(), V3(sc, sc, sc)); tufts.setMatrixAt(i, _m4); tufts.setColorAt(i, _c.set(c < 0.5 ? 0x5f9a43 : c < 0.8 ? 0x77ad52 : 0xb9c96a)); });

  // ---------------- countryside context ----------------
  // crop fields, a road with cars, a bike path with cyclists, cows, village houses, a windmill
  const rF = rng(4), fieldCols = [0xa9d27c, 0x9bc76c, 0xc6d987, 0x8cbd62, 0xd8d08a];
  for (let i = -5; i < 5; i++) for (let j = 0; j < 3; j++) {
    const f = kit.box(scene, [58, 0.06, 40], fieldCols[Math.floor(rF() * 5)], [i * 60 + 30, G, 75 + j * 42 + (j > 0 ? 10 : 0)]); f.castShadow = false;
  }
  const roadZ = 100;
  kit.box(scene, [800, 0.08, 7], 0x6c6f73, [0, G, roadZ]).castShadow = false;
  const cars = [];
  for (let n = 0; n < 10; n++) cars.push({ c: kit.car(scene, [0, G, 0], P.cars[n % P.cars.length]), x0: n * 80, v: n % 2 ? 14 : -12, z: roadZ + (n % 2 ? -1.7 : 1.7) });
  const bikeZ = 92;
  kit.box(scene, [800, 0.08, 2.6], 0xc77b5a, [0, G, bikeZ]).castShadow = false;
  const bikes = [];
  for (let n = 0; n < 8; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [1.7, 0.08, 0.1], 0x222222, [0, 0.55, 0]);
    for (const dx of [-0.65, 0.65]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.05, 6, 14), kit.mat(0x222222)); w.position.set(dx, 0.34, 0); g.add(w); }
    const p = kit.person(g, [0, 0.45, 0], 0.85); p.rotation.z = -0.15;
    bikes.push({ g, x0: n * 95, v: n % 2 ? 5.5 : -5 });
  }
  const cows = [], rC = rng(12);
  for (let n = 0; n < 14; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [2.0, 1.0, 0.9], 0xf4f1ea, [0, 0.7, 0]);
    kit.box(g, [0.9, 0.5, 0.92], 0x2b2b2b, [0.3, 0.95, 0]);
    kit.box(g, [0.6, 0.55, 0.6], 0xf4f1ea, [1.2, 1.15, 0]);
    for (const [dx, dz] of [[0.7, 0.3], [0.7, -0.3], [-0.7, 0.3], [-0.7, -0.3]]) kit.box(g, [0.18, 0.7, 0.18], 0x2b2b2b, [dx, 0, dz]);
    const x = (rC() < 0.5 ? -1 : 1) * (25 + rC() * 90), z = 55 + rC() * 90;
    g.position.set(x, G, z); g.rotation.y = rC() * 6;
    cows.push({ g, ph: rC() * 6, x, z });
  }
  const rH = rng(9), brick = [0xa8553f, 0xb8664a, 0x8f4a3a, 0xc27a56], roof = [0x3a3f47, 0x7a3b2e, 0x4b4f55];
  const house = (x, z, ry) => {
    const g = new THREE.Group(); g.position.set(x, G, z); g.rotation.y = ry; scene.add(g);
    const w = 6 + rH() * 3, d = 8, h = 4 + rH() * 3;
    kit.box(g, [w, h, d], brick[Math.floor(rH() * 4)], [0, 0, 0]);
    const geo = new THREE.CylinderGeometry(w * 0.6, w * 0.6, d + 0.4, 3); geo.rotateX(-Math.PI / 2);
    const rf = new THREE.Mesh(geo, kit.mat(roof[Math.floor(rH() * 3)])); rf.position.set(0, h + w * 0.15, 0); rf.scale.set(1.0, 0.55, 1); rf.castShadow = true; g.add(rf);
    for (let k = -1; k <= 1; k++) kit.box(g, [1.1, 1.3, 0.1], 0x2d3a46, [k * (w / 3.2), h * 0.45, d / 2 + 0.02]);
  };
  for (let n = 0; n < 70; n++) { const x = -260 + (n % 14) * 38 + rH() * 10, z = 150 + Math.floor(n / 14) * 26 + rH() * 8; if (Math.abs(x) < 30 && z < 180) continue; house(x, z, (rH() - 0.5) * 0.3); }
  for (let n = 0; n < 30; n++) house(-200 - rH() * 120, -40 + n * 9, Math.PI / 2);
  // windmill
  const mill = new THREE.Group(); mill.position.set(-120, G, 135); scene.add(mill);
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 4.2, 16, 8), kit.mat(0x5b5a58)); tower.position.y = 8; tower.castShadow = true; mill.add(tower);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(3.2, 4, 8), kit.mat(0x3a3f47)); cap.position.y = 18; mill.add(cap);
  const sails = new THREE.Group(); sails.position.set(0, 16.5, 3.4); mill.add(sails);
  for (let k = 0; k < 4; k++) { const a = new THREE.Group(); a.rotation.z = k * Math.PI / 2; sails.add(a); kit.box(a, [0.4, 11, 0.2], 0x3a2e24, [0, 0, 0]); kit.box(a, [2.0, 8, 0.1], 0xf1ece2, [1.1, 2.5, 0]); }
  mill.rotation.y = 0.5;

  // ---------------- the bridge ----------------
  const NPL = Math.round((ZOE - ZFE) / 0.3);
  const plankGeo = new THREE.BoxGeometry(WT, 1, 0.28); plankGeo.translate(0, 0.5, 0);
  const planks = inst(scene, plankGeo, wallM, NPL * 2);
  const plankZ = k => ZFE + (k + 0.5) * 0.3;
  const rP = rng(5), plankShade = Array.from({ length: NPL * 2 }, () => 0.9 + rP() * 0.2);
  const BROWN = new THREE.Color(0x8a6a4a), PALE = new THREE.Color(0xd8c29a), ROT = new THREE.Color(0x3a3127);
  const setPlanks = (rise, colorFn) => {
    for (let s = 0; s < 2; s++) for (let k = 0; k < NPL; k++) {
      const i = s * NPL + k, z = plankZ(k), top = wallTop(z), r = clamp(rise(z));
      const h = Math.max(0.001, (top - F) * r);
      _m4.makeScale(1, h, 1); _m4.setPosition(s ? HW + WT / 2 : -HW - WT / 2, F, z);
      planks.setMatrixAt(i, _m4);
      planks.setColorAt(i, colorFn(i, z, s).multiplyScalar(plankShade[i]));
    }
    planks.instanceMatrix.needsUpdate = true; if (planks.instanceColor) planks.instanceColor.needsUpdate = true;
  };
  // deck + steps
  const deck = new THREE.Group(); scene.add(deck);
  kit.box(deck, [2 * HW, 0.12, 16], 0, [0, DK - 0.12, 0], { material: deckM });
  for (const sd of [1, -1]) for (let k = 0; k < 10; k++) {
    const z = sd * (8 + (k + 0.5) * 0.9), y = DK + (k + 1) * 0.21;
    kit.box(deck, [2 * HW, y - F, 0.9], 0, [0, F, z], { material: deckM });
    kit.box(deck, [2 * HW, 0.03, 0.12], 0xc9a77a, [0, y, z + sd * 0.4]);
  }
  for (const [z0, z1] of [[17, ZOE], [ZFE, -17]]) kit.box(deck, [2 * HW, G - F - 0.02, z1 - z0], 0, [0, F, (z0 + z1) / 2], { material: deckM });
  // waterproof foil on the water side of each wall (grows in S9)
  const foilM = kit.mat(0x2a2a2e, { roughness: 0.35, metalness: 0.2, unique: true, transparent: true });
  const foils = [-1, 1].map(s => kit.box(scene, [0.04, WL + 0.03 - F, ZO - ZI], 0, [s * (HW + WT + 0.03), F, (ZI + ZO) / 2], { material: foilM }));
  // concrete slab + anchors on the moat floor
  const slabG = new THREE.Group(); scene.add(slabG);
  kit.box(slabG, [3.2, 0.4, ZO - ZI + 2], 0xb9b4ab, [0, F - 0.02, (ZI + ZO) / 2]);
  for (let z = ZI + 1; z < ZO; z += 3) for (const s of [-1, 1]) kit.box(slabG, [0.18, 0.9, 0.18], 0x3f4347, [s * (HW + WT / 2), F + 0.3, z]);
  // pump under the deck + outlet pipe into the moat
  const pumpG = new THREE.Group(); scene.add(pumpG);
  kit.box(pumpG, [0.9, 0.6, 0.9], 0xe8402f, [0, F + 0.4, 0]);
  kit.rod(pumpG, [0, F + 0.7, 0], [1.6, F + 0.7, 0], 0.09, 0x8e959c);
  kit.rod(pumpG, [1.6, F + 0.7, 0], [1.6, -0.5, 0], 0.09, 0x8e959c);
  kit.rod(pumpG, [1.6, -0.5, 0], [2.6, -0.5, 0], 0.09, 0x8e959c);
  const drops = []; for (let n = 0; n < 14; n++) { const d = kit.box(scene, [0.16, 0.16, 0.16], 0xbfe6f7, [0, 0, 0], { center: true }); d.castShadow = false; d.visible = false; drops.push(d); }
  // water that rains/pours into the trench (S11-S13)
  const innerWaterM = kit.mat(0x6fb3d2, { roughness: 0.3, unique: true, transparent: true, opacity: 0.85 });
  const innerWater = kit.box(scene, [2 * HW - 0.02, 1, 16], 0, [0, DK, 0], { material: innerWaterM }); innerWater.castShadow = false; innerWater.visible = false;
  // overflow splashes at the wall tops (S11)
  const splashes = []; for (let n = 0; n < 24; n++) { const d = kit.box(scene, [0.12, 0.12, 0.12], 0xe8f6fc, [0, 0, 0], { center: true }); d.castShadow = false; d.visible = false; splashes.push(d); }

  // adjustable dams at both ends of the moat
  const dams = [1, -1].map(s => {
    const g = new THREE.Group(); scene.add(g);
    const x0 = s * 53, x1 = s * 80, cx = (x0 + x1) / 2, w = Math.abs(x1 - x0);
    kit.box(g, [w, WL - 0.3 + 1.0, 1.4], 0xb9b4ab, [cx, -1.0, -35]);
    const gate = kit.box(g, [w - 1, 0.7, 0.4], 0xd8c29a, [cx, -0.3, -35]);
    for (let k = 0; k <= 4; k++) kit.box(g, [0.5, 2.6, 0.5], 0x8e959c, [x0 + s * (0.5 + k * (w - 1) / 4), -1.0, -35.2]);
    const fallM = kit.mat(0xd9f1fb, { unique: true, transparent: true, opacity: 0.8, emissive: 0x9fd6ee, emissiveIntensity: 0.25 });
    const fall = kit.box(g, [w - 1.4, 1, 0.12], 0, [cx, -1.0, -35.9], { material: fallM }); fall.castShadow = false; fall.visible = false;
    const foam = []; for (let n = 0; n < 18; n++) { const f = kit.box(g, [0.35, 0.25, 0.35], 0xffffff, [0, 0, 0], { center: true }); f.castShadow = false; f.visible = false; foam.push(f); }
    return { g, gate, fall, foam, cx, w };
  });

  // naive arched footbridge (S1-S3)
  const arch = new THREE.Group(); scene.add(arch);
  const archPl = [], AZ0 = -15, AZ1 = 16, AN = 30, archY = z => G + 4.2 * Math.sin(Math.PI * (z - AZ0) / (AZ1 - AZ0));
  for (let k = 0; k < AN; k++) {
    const z = AZ0 + (k + 0.5) * (AZ1 - AZ0) / AN, y = archY(z), sl = Math.atan2(archY(z + 0.1) - archY(z - 0.1), 0.2);
    const g = new THREE.Group(); g.position.set(0, y, z); g.rotation.x = -sl; arch.add(g);
    kit.box(g, [2.6, 0.18, 1.0], 0x9a7350, [0, -0.18, 0]);
    if (k % 3 === 0) for (const s of [-1, 1]) kit.box(g, [0.14, 1.1, 0.14], 0x6b4a32, [s * 1.2, 0, 0]);
    kit.box(g, [0.1, 0.1, 1.05], 0x6b4a32, [1.2, 1.05, 0]); kit.box(g, [0.1, 0.1, 1.05], 0x6b4a32, [-1.2, 1.05, 0]);
    archPl.push(g);
  }

  // ---------------- life: walkers, waiting hikers, ducks, ripples ----------------
  const LW = ZOE - ZFE + 14;
  const walkers = [];
  for (let n = 0; n < 12; n++) walkers.push({ p: kit.person(scene, [0, 0, 0], 1.0), ph: (n * 0.37 * LW) % LW, v: (n % 3 === 1 ? -1 : 1) * (1.25 + (n % 4) * 0.12), x: n % 2 ? 0.25 : -0.25 });
  const walkZ = (w, t) => { const u = ((w.ph + Math.abs(w.v) * t) % LW + LW) % LW; return w.v > 0 ? ZFE - 7 + u : ZOE + 7 - u; };
  const hikers = kit.crowd(scene, 9, [2.5, ZOE + 2, 9, ZOE + 9], G, 17);
  const fortHikers = kit.crowd(scene, 5, [-5, ZFE - 8, 5, ZFE - 3], G, 23);
  const ducks = [], rD = rng(3);
  for (let n = 0; n < 9; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [0.6, 0.3, 0.35], n % 3 ? 0x7a5a3a : 0x3f6b3a, [0, 0, 0]);
    kit.box(g, [0.22, 0.25, 0.22], n % 3 ? 0x6b4a32 : 0x2f6b4a, [0.32, 0.25, 0]);
    kit.box(g, [0.14, 0.06, 0.1], 0xf2b632, [0.48, 0.28, 0]);
    const wk = kit.box(g, [1.6, 0.02, 0.5], 0xe8f4fa, [-1.0, -0.02, 0]); wk.castShadow = false;
    ducks.push({ g, cx: (rD() < 0.5 ? -1 : 1) * (8 + rD() * 30), cz: -6 + rD() * 14, r: 2 + rD() * 4, w: (rD() < 0.5 ? -1 : 1) * (0.2 + rD() * 0.2), ph: rD() * 6 });
  }
  for (const [cx, cz, r, w] of [[-3.6, -1.0, 1.4, 0.9], [-5.5, 2.0, 1.2, -0.8], [-3.0, -5.0, 1.3, 1.0], [-2.4, 2.5, 0.9, 1.3], [-6.5, -3.0, 1.6, -1.1], [-4.2, 5.0, 1.1, 1.2], [-2.2, -8.0, 1.0, -1.3], [-7.5, 1.0, 1.4, 1.0]]) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [0.6, 0.3, 0.35], 0x7a5a3a, [0, 0, 0]); kit.box(g, [0.22, 0.25, 0.22], 0x2f6b4a, [0.32, 0.25, 0]); kit.box(g, [0.14, 0.06, 0.1], 0xf2b632, [0.48, 0.28, 0]);
    const wk = kit.box(g, [0.8, 0.02, 0.4], 0xe8f4fa, [-0.65, -0.02, 0]); wk.castShadow = false;
    ducks.push({ g, cx, cz, r, w, ph: cx, near: true });
  }
  const ripples = [], rRp = rng(14);
  for (let n = 0; n < 40; n++) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 24), kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.5 }));
    m.rotation.x = -Math.PI / 2; m.castShadow = false; scene.add(m);
    let x, z; do { x = -70 + rRp() * 140; z = -30 + rRp() * 60; } while ((!pip(waterR, x, z) && !pip(waterL, x, z)) || Math.abs(x) < 2.5);
    ripples.push({ m, x, z, ph: rRp() * 3, s: 1.5 + rRp() * 2 });
  }
  // rain (S11)
  const NR = 700, rainM = new THREE.MeshBasicMaterial({ color: 0xdfeaf2, transparent: true, opacity: 0.7 });
  const rain = inst(scene, new THREE.BoxGeometry(0.03, 0.7, 0.03), rainM, NR, false); rain.visible = false;
  const rainSeed = Array.from({ length: NR }, (_, i) => { const r = rng(i + 100); return [r(), r(), r()]; });

  // Gus
  const GS = 0.5, gus = kit.pigeon(scene, GS); gus.visible = false;
  const GF = 0.42, GUS_END = V3(HW + WT / 2, WL + 0.05, 3.2);

  // overlays
  const L = {
    warn: kit.label(scene, '!', [0, 0, 0], 4, { color: '#ff4a2e', stroke: '#ffffff' }),
    width: kit.label(scene, '1.2 m WIDE', [0, 0, 0], 2),
    wood: kit.label(scene, 'TREATED WOOD', [0, 0, 0], 2),
    foil: kit.label(scene, 'WATERPROOF FOIL', [0, 0, 0], 2),
    slab: kit.label(scene, 'CONCRETE SLAB', [0, 0, 0], 2),
    dam: kit.label(scene, 'ADJUSTABLE DAM', [0, 0, 0], 2),
    pump: kit.label(scene, 'PUMP', [0, 0, 0], 2),
    title: kit.label(scene, 'MOSES BRIDGE', [0, 0, 0], 4),
    sub: kit.label(scene, 'Netherlands', [0, 0, 0], 2, { weight: 700 }),
  };
  const B = { where: kit.bubble(scene, 'Where is it?', [0, 0, 0], 3), huh: kit.bubble(scene, '?!', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3), wow: kit.bubble(scene, 'Dry feet!', [0, 0, 0], 3) };
  Object.values(L).concat(Object.values(B)).forEach(o => (o.visible = false));

  const pk = (t, t0, d = 0.4) => (t < t0 ? 0 : prog(t, t0, d, ease.back));
  const shownL = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, frac, pk(t, a)); else o.visible = false; };
  const bubbleAt = (o, t, a, b, wp, cam, frac = 0.07) => {
    if (!(t >= a && t < b)) { o.visible = false; return; }
    let [x, y] = toScreen(wp, cam); x = clamp(x, -0.8, 0.5);
    if (y > -0.2 - 2 * frac && y < 0.22) y = y > -0.05 ? 0.22 : -0.22 - 2 * frac;
    y = clamp(y, -0.92, 0.9 - 2 * frac);
    screenPlace(o, cam, x, y, frac, pk(t, a));
  };

  // ---------------- timeline ----------------
  const trenchOn = t => t >= T0(4) + 0.3;
  const riseAt = t => z => prog(t, T0(4) + 0.4 + (z - ZFE) / (ZOE - ZFE) * 1.6, 0.6, ease.out);
  const gusGag = t => {               // S15: circles, spots the heads, double take
    const t0 = T0(15), tSpot = t0 + 2.6;
    const a = 0.9 + 1.25 * Math.min(t, tSpot) - 1.25 * t0 + 0.25 * Math.max(0, t - tSpot);
    const p = V3(Math.sin(a) * 8, 5.5 + Math.sin(a * 2) * 0.4, 2 + Math.cos(a) * 8);
    return { p, a, spotted: t > tSpot };
  };
  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    const storm = inS(t, 11) ? prog(t, T0(11), 0.8) * (1 - prog(t, T1(11) + 0.5, 0.8)) : inS(t, 12) ? 1 - prog(t, T0(12) + 0.3, 1.2) : 0;
    hemi.intensity = (1.5 - 0.5 * prog(t, T0(17) - 0.3, 1.6)) * (1 - 0.35 * storm);
    sun.intensity = 2.6 * (1 - 0.6 * storm);

    // trench
    const tr = trenchOn(t);
    fillA.visible = fillB.visible = !tr;
    strip.visible = !tr; strip.scale.x = 1;
    if (t >= T0(4) && t < T0(4) + 0.6) { strip.visible = true; strip.scale.x = Math.max(0.01, 1 - prog(t, T0(4), 0.6)); }
    deck.visible = t >= T0(4) + 1.2; deck.position.y = deck.visible ? -3 * (1 - prog(t, T0(4) + 1.2, 1.0, ease.out)) : 0;
    planks.visible = tr;
    const rotK = inS(t, 8) ? prog(t, T0(8) + 0.5, 2.4) : 0, swapK = t >= T0(9) ? prog(t, T0(9) + 0.3, 1.6) : 0;
    const rotSet = i => (i * 7) % 5 === 0 || (i * 3) % 7 === 0;
    if (tr) setPlanks(t < T0(5) ? riseAt(t) : () => 1, (i, z) => {
      const base = _c.copy(BROWN);
      if (t >= T0(9)) { const w = clamp(swapK * 1.6 - (z - ZFE) / (ZOE - ZFE) * 0.6); return base.lerp(PALE, w); }
      if (rotK > 0 && rotSet(i)) return base.lerp(ROT, rotK);
      return base;
    });
    // foil grows in S9
    foils.forEach(f => { const k = t >= T0(9) ? prog(t, T0(9) + 1.4, 1.4) : 0; f.visible = k > 0.01; f.scale.z = Math.max(0.01, k); f.position.z = ZI + (ZO - ZI) * k / 2; });
    // x-ray (S8-S10 see the walls under water; S10 + S13 walls translucent)
    const xr = inS(t, 9, 10) || inS(t, 13) ? 1 : 0;
    const wallX = inS(t, 10) || inS(t, 13) ? 1 : 0;
    waterM.opacity = 1 - 0.55 * xr * prog(t, inS(t, 13) ? T0(13) : T0(9), 0.5); waterM.depthWrite = waterM.opacity > 0.9;
    wallM.opacity = 1 - 0.65 * wallX; wallM.depthWrite = wallX === 0;
    foilM.opacity = 1 - 0.7 * wallX; foilM.depthWrite = wallX === 0;
    slabG.visible = t >= T0(10); slabG.position.y = slabG.visible ? -3 * (1 - prog(t, T0(10) + 0.3, 1.0, ease.out)) : 0;
    pumpG.visible = t >= T0(13);

    // water level: storm rise (S11), dams lower it (S12), dry moat refills (S16)
    let lv = 0;
    if (inS(t, 11)) lv = 0.16 * prog(t, T0(11) + 0.6, 2.2);
    if (inS(t, 12)) lv = 0.16 * (1 - prog(t, T0(12) + 1.0, 2.6));
    if (inS(t, 16)) lv = lerp(F + 0.15, WL, prog(t, T0(16) + 0.6, 3.6, ease.inOut));
    setLevel(lv);
    bushes.visible = inS(t, 16) && lv < -0.4;
    // trench inner water (S11 overflow -> S13 pumped out)
    let iw = 0;
    if (inS(t, 11)) iw = 0.45 * prog(t, T0(11) + 1.6, 1.6);
    if (inS(t, 12)) iw = 0.45;
    if (inS(t, 13)) iw = 0.45 * (1 - prog(t, T0(13) + 0.6, 2.4));
    innerWater.visible = iw > 0.01; innerWater.scale.y = Math.max(0.01, iw);
    splashes.forEach((d, n) => {
      const on_ = inS(t, 11) && t > T0(11) + 1.4; d.visible = on_;
      if (on_) { const ph = ((t * 1.6 + n * 0.37) % 1), s = n % 2 ? 1 : -1, z = -9 + (n * 0.77 % 18); d.position.set(s * (HW + WT / 2) - s * ph * 0.5, WL + 0.1 + Math.sin(ph * Math.PI) * 0.35 - ph * 0.6, z); }
    });
    drops.forEach((d, n) => {
      const on_ = inS(t, 13) && t > T0(13) + 0.6 && t < T1(13); d.visible = on_;
      if (on_) { const ph = ((t * 1.2 + n / drops.length) % 1); d.position.set(2.6 + ph * 2.2, -0.5 + Math.sin(ph * Math.PI) * 0.4 - ph * 0.3, (n % 3 - 1) * 0.12); }
    });
    // dams
    dams.forEach(dm => {
      const open = inS(t, 12) ? prog(t, T0(12) + 0.6, 0.9) : 0;
      dm.gate.position.y = -0.3 - 0.45 * open;
      const flow = inS(t, 12) && open > 0.3;
      dm.fall.visible = flow; dm.fall.scale.y = 1.1; dm.fall.position.y = -1.05;
      dm.fall.material.opacity = 0.55 + 0.25 * Math.sin(t * 20);
      dm.foam.forEach((f, n) => { f.visible = flow; if (flow) { const ph = (t * 1.3 + n / 18) % 1; f.position.set(dm.cx + (n / 17 - 0.5) * (dm.w - 2), -0.95 + Math.sin(ph * Math.PI) * 0.6, -36.2 - ph * 2.5); f.rotation.y = t * 3 + n; } });
    });
    // rain
    rain.visible = storm > 0.05;
    if (rain.visible) {
      const c = V3(4, 0, 2);
      for (let i = 0; i < NR; i++) { const [a, b, cc] = rainSeed[i]; const y = 9 - ((t * 14 + cc * 10) % 10); _m4.makeTranslation(c.x + (a - 0.5) * 30, y, c.z + (b - 0.5) * 30); rain.setMatrixAt(i, _m4); }
      rain.instanceMatrix.needsUpdate = true; rainM.opacity = 0.7 * storm;
    }

    // arch bridge: planks pop in (S1), stays (S2), sinks (S3)
    arch.visible = t >= T0(1) && t < T0(3) + 1.6;
    archPl.forEach((g, k) => { const ta = T0(1) + 0.2 + k * 0.07; kit.popScale(g, arch.visible ? prog(t, ta, 0.35, ease.back) : 0); });
    arch.position.y = -7 * prog(t, T0(3) + 0.1, 1.4, ease.in);

    // walkers in the trench
    const crossOn = t >= T0(5) + 0.4;
    walkers.forEach((w, n) => {
      let z = walkZ(w, t), on_ = crossOn;
      if (inS(t, 7)) z = walkZ(w, t);                    // keep walking
      if (inS(t, 15)) on_ = n < 2 && t > T0(15) + 2.0;   // only two heads glide by in the Gus gag
      if (inS(t, 15) && on_) z = lerp(-9, 9, prog(t, T0(15) + 2.0, D(15), ease.linear)) - n * 1.6;
      if (inS(t, 5) && n > 0) on_ = false;                // first walker enters alone
      if (inS(t, 5) && n === 0) z = lerp(ZOE + 3, 4, prog(t, T0(5) + 0.3, D(5) - 0.3, ease.linear));
      if (inS(t, 8)) on_ = on_ && n % 2 === 0;
      if (t >= T0(18)) { z = 2.4 - ((w.ph * 0.6 + 1.7 * (t - T0(18))) % 22); on_ = true; }
      w.p.visible = on_;
      const y = walkY(z) + Math.abs(Math.sin(t * 6 + n)) * 0.05;
      w.p.position.set(t >= T0(18) ? -0.3 : w.x, y, z); w.p.rotation.y = w.v > 0 && t < T0(18) ? 0 : Math.PI;
    });
    hikers.forEach((p, n) => { p.visible = t < T0(5) || t >= T0(16); p.position.y = G + Math.abs(Math.sin(t * 3 + n)) * 0.08; p.rotation.y = Math.sin(t + n) * 0.5; });
    fortHikers.forEach((p, n) => { p.position.y = G + Math.abs(Math.sin(t * 2.5 + n)) * 0.08; });

    // ambient life
    reeds.forEach(r => (r.g.rotation.z = Math.sin(t * 1.8 + r.ph) * 0.07 * (1 + storm * 2)));
    const dry = level < -0.5;
    ducks.forEach(d => { d.g.visible = !dry && (!d.near || t >= T0(17)); const a = d.ph + d.w * t; d.g.position.set(d.cx + Math.cos(a) * d.r, level + 0.12, d.cz + Math.sin(a) * d.r * 0.5); d.g.rotation.y = -a - Math.sign(d.w) * Math.PI / 2; });
    ripples.forEach(r => { const ph = ((t + r.ph) % 3) / 3; r.m.visible = !dry; r.m.position.set(r.x, level + 0.02, r.z); r.m.scale.setScalar(0.3 + ph * r.s); r.m.material.opacity = 0.55 * (1 - ph); });
    cars.forEach(c => { const x = -400 + (((c.x0 + c.v * t) % 800) + 800) % 800; c.c.position.set(x, G, c.z); c.c.rotation.y = c.v > 0 ? 0 : Math.PI; });
    bikes.forEach(b => { const x = -300 + (((b.x0 + b.v * t) % 600) + 600) % 600; b.g.position.set(x, G, bikeZ + (b.v > 0 ? -0.6 : 0.6)); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; });
    cows.forEach(c => { c.g.position.x = c.x + Math.sin(t * 0.3 + c.ph) * 1.5; c.g.rotation.z = Math.sin(t * 2 + c.ph) * 0.02; });
    sails.rotation.z = -t * 1.1;

    // Gus: gag (S15) and final perch (S18)
    let gOn = false;
    if (inS(t, 15)) {
      gOn = true; gus.scale.setScalar(GS);
      const g = gusGag(t); gus.position.copy(g.p);
      let yaw = -g.a + Math.PI;                       // tangent of the circle (counter-clockwise from above)
      if (g.spotted) { const dt = t - T0(15) - 2.6; const toC = Math.atan2(-(0 - g.p.z + 2 * 0), (0 - g.p.x)); yaw = toC + Math.sin(dt * 9) * 0.9 * Math.exp(-dt * 1.2); }
      gus.rotation.set(0, yaw, 0.15); gus.userData.flap(t, true);
    } else if (t >= T0(18)) {
      gOn = true; gus.scale.setScalar(GF);
      const k = prog(t, T0(18), 0.9, ease.out);
      gus.position.set(GUS_END.x + lerp(2.5, 0, k), GUS_END.y + lerp(2.2, 0, k), GUS_END.z + lerp(-1.5, 0, k));
      gus.rotation.set(0, gusYawEnd + Math.sin(t * 1.8) * 0.12, 0); gus.userData.flap(t, k < 0.97);
      if (k >= 0.97) gus.position.y += Math.abs(Math.sin(t * 4)) * 0.01;
    }
    gus.visible = gOn;
  });

  // final camera geometry (S18): Gus front three-quarter, camera pushing in over the water
  const finalB = u => lerp(1.9, 0.8, u), finalD = u => lerp(4.6, 3.4, u);
  const gusYawEnd = (() => { const b = finalB(0.7) - 0.85; return Math.atan2(-Math.cos(b), Math.sin(b)); })();

  // ---------------- overlays (screen space, after the camera moves) ----------------
  const post = (t, cam) => {
    bubbleAt(L.warn, t, T0(2) + 3.2, T0(3), V3(0, G + 6.5, 0.5), cam, 0.1);
    shownL(L.width, t, wt(/metre|meter/i, 4, 2.5), T0(5), 0, -0.7, 0.07, cam);
    bubbleAt(B.wow, t, T0(5) + 2.2, T0(6), V3(0.3, walkY(4) + 2.0, 4), cam, 0.065);
    shownL(L.wood, t, wt(/treated/i, 9, 0.8), T0(10), 0, 0.72, 0.06, cam);
    shownL(L.foil, t, wt(/foil/i, 9, 2.5), T0(10), 0, -0.72, 0.06, cam);
    shownL(L.slab, t, wt(/slab/i, 10, 1.5), T0(11), 0, -0.72, 0.06, cam);
    shownL(L.dam, t, wt(/dams/i, 12, 0.8), T0(13), 0, 0.72, 0.06, cam);
    shownL(L.pump, t, wt(/pumped/i, 13, 1.5), T0(14), 0, -0.72, 0.06, cam);
    if (inS(t, 15)) {
      const g = gusGag(t);
      bubbleAt(B.where, t, T0(15) + 0.5, T0(15) + 2.5, g.p.clone().add(V3(0, 1.0, 0)), cam, 0.065);
      bubbleAt(B.huh, t, T0(15) + 3.0, T0(16), g.p.clone().add(V3(0, 1.0, 0)), cam, 0.065);
    } else { B.where.visible = false; B.huh.visible = false; }
    shownL(L.title, t, T0(17) + 0.5, T0(18), 0, 0.76, 0.11, cam);
    shownL(L.sub, t, T0(17) + 1.0, T0(18), 0, 0.40, 0.055, cam);
    if (t >= T0(18) + 0.9) {
      const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.2, 0));
      const [hx, hy] = toScreen(hd, cam);
      screenPlace(B.next, cam, clamp(hx + 0.17, -0.8, 0.5), Math.min(hy - 0.04, -0.33), 0.07, pk(t, T0(18) + 0.9));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0, drift: 0 }), post);
  const K = u => ease.cruise(u);
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0) => (t, u) => { const k = K(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(a) * r, cy + lerp(h0, h1, k), cz + Math.cos(a) * r], look: [cx, cy + ly, cz] }; };
  const lin = (p0, p1, l0, l1) => (t, u) => { const k = K(u); return { pos: p0.map((v, i) => lerp(v, p1[i], k)), look: l0.map((v, i) => lerp(v, l1[i], k)) }; };
  // S0 hook: fast low skim along the outer bank, fence posts and reeds whipping past, swinging toward the fort
  dir.follow(0, (t, u) => {
    const A = [-46, 41], Bp = [-4, 15.2], k = u;
    const x = lerp(A[0], Bp[0], k), z = lerp(A[1], Bp[1], k) - 3.2;
    const yaw = lerp(1.15, 2.7, ease.inOut(k));
    return { pos: [x, 1.7 + Math.sin(t * 3) * 0.15, z], look: [x + Math.sin(yaw) * 10, 1.0, z + Math.cos(yaw) * 10] };
  });
  dir.follow(T0(1), orbitF(0, G + 2, 0, 26, 16, 7, 4, 1.3, 0.1, 0));
  dir.follow(T0(2), lin([-16, 1.7, 40], [14, 1.6, 35], [-3, 2.8, -4], [1, 3.2, -2]));
  dir.follow(T0(3), (t, u) => {
    const k = K(u);
    const a = lerp(0.9, -0.45, k), r = lerp(28, 9, k);
    return { pos: [Math.sin(a) * r, lerp(11, 4.2, k), 1 + Math.cos(a) * r], look: [0, lerp(1.5, -1.0, k), lerp(0, -1, k)] };
  });
  dir.follow(T0(5), (t, u) => { const z = lerp(ZOE + 3, 4, prog(t, T0(5) + 0.3, D(5) - 0.3, ease.linear)); return { pos: [lerp(1.6, 0.9, u), walkY(z) + 2.6, z + 3.6], look: [0, walkY(z - 4) + 0.6, z - 4] }; });
  dir.follow(T0(6), (t, u) => { const k = K(u), x = lerp(13, 7, k), z = lerp(6, 1, k), a = lerp(0.35, -1.25, ease.inOut(u)); return { pos: [x, 0.5, z], look: [x - Math.cos(a) * 12, 0.2, z + Math.sin(a) * 12] }; });
  dir.follow(T0(7), (t, u) => { const z = lerp(9, -3, u); return { pos: [0.1, walkY(z) + 1.55, z], look: [lerp(1.6, -1.6, K(u)), walkY(z) + 1.0, z - 5] }; });
  dir.follow(T0(8), lin([-0.35, DK + 1.5, -3], [-0.3, DK + 1.3, 3], [0.7, DK + 0.6, -0.5], [0.7, DK + 0.5, 5.5]));
  dir.follow(T0(9), orbitF(0, F + 1, 0, 8, 5, 4.4, 3.0, 0.3, -1.5, 1.4));
  dir.follow(T0(11), lin([5.0, 1.4, 8], [2.4, 0.9, -2], [0, -0.2, 2], [0, -0.4, -6]));
  dir.follow(T0(12), lin([74, 3.4, -52], [63, 1.6, -45], [66, -0.4, -35], [67, -0.6, -35]));
  dir.follow(T0(13), orbitF(0, DK, 0, 6.5, 4.2, 3.4, 2.2, 0.3, 1.75, 1.0));
  dir.follow(T0(14), lin([1.4, G + 1.2, ZFE - 3], [1.0, 0.3, ZFE + 14], [0, DK + 1, -6], [0, DK + 0.7, 14]));
  dir.follow(T0(15), (t, u) => {
    const g = gusGag(t), ca = gusGag(t - 0.35).a;
    const pos = V3(Math.sin(ca) * 11.5, 8.2, 2 + Math.cos(ca) * 11.5);
    const look = g.p.clone().lerp(V3(0, DK + 1, 0), 0.25 + 0.2 * K(u));
    return { pos: pos.toArray(), look: look.toArray() };
  });
  dir.follow(T0(16), orbitF(0, 0, 0, 62, 44, 34, 20, -0.7, 0.4, -2));
  dir.follow(T0(17), orbitF(0, 0, 0, 30, 19, 12, 6, 1.45, 0.3, 0));
  // S18 final: Gus on the wall top, front three-quarter, camera pushing in over the water
  dir.follow(T0(18), (t, u) => {
    const g = GUS_END.clone(); g.y += 0.75 * GF;
    const b = finalB(u), d = finalD(u);
    const fw = V3(-Math.sin(b), 0, -Math.cos(b));           // horizontal view direction (camera -> Gus), looking down the trench
    const pos = g.clone().addScaledVector(fw, -d); pos.y += 0.32 * d;
    pos.add(V3(Math.sin(t * 2.3) * 0.12, Math.sin(t * 3.1) * 0.07, Math.cos(t * 1.9) * 0.12));     // light handheld sway
    const v = g.clone().sub(pos), Lh = Math.hypot(v.x, v.z);
    const pitch = Math.atan2(v.y, Lh) + Math.atan(0.5 * Math.tan(THREE.MathUtils.degToRad(25)));
    const look = pos.clone().add(V3(v.x / Lh * Math.cos(pitch), Math.sin(pitch), v.z / Lh * Math.cos(pitch)).multiplyScalar(10));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  dir.punch([wt(/away/i, 2, 5), T0(3) + 0.1, wt(/metre|meter/i, 4, 2.5), wt(/moses/i, 7, 3), T0(9) + 0.1, wt(/dams/i, 12, 0.8), T0(14) + 0.1, T0(15) + 2.7, T0(17) + 0.5].map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(2) + 3.2, wt(/metre|meter/i, 4, 2.5), T0(5) + 2.2, wt(/treated/i, 9, 0.8), wt(/foil/i, 9, 2.5), wt(/slab/i, 10, 1.5), wt(/dams/i, 12, 0.8), wt(/pumped/i, 13, 1.5), T0(15) + 0.5, T0(15) + 3.0, T0(17) + 0.5, T0(18) + 0.9].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 1.0, type: 'thud' }, { t: T0(10) + 1.2, type: 'thud' }, { t: T0(9) + 0.3, type: 'ding' }, { t: T0(16) + 4.0, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
