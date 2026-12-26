// Kailasa Temple, Ellora: a subtractive build. One block per script sentence (T0(i) = start of sentence i).
// World: hill top y = 32; pit x -24..24, z -84..0 (front scarp at z = 0, valley at z > 0). Rock fill = instanced cells
// that shrink top-down; the finished temple model sits inside them and is revealed as they go.
import { H, PX0, PZ0, ROCK, ROCK_D, HILL, DARK, instBoxes, elephant, oxcart, hut, bus, parthenon, buildTemple } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;

  // ---------------- ground, hill ----------------
  kit.plane(scene, [3000, 3000], 0xb9a878, [0, -0.02, 0]);
  const solids = [];   // static AABBs the camera must stay out of: [x0,y0,z0,x1,y1,z1]
  const hillMeshes = [];
  const hillPiece = (x0, x1, z0, z1, seed, alongX = true) => {
    const r = rng(seed), list = [], cols = [];
    for (let k = 0; k < 8; k++) {
      const y = k * 4 + 2;
      let a = alongX ? x0 : z0; const end = alongX ? x1 : z1;
      while (a < end - 0.01) {
        const b = Math.min(end, a + 8 + r() * 16);
        cols.push(new THREE.Color(HILL).multiplyScalar(0.78 + 0.34 * r()));
        const jz = z1 === 0 && alongX ? r() * 1.2 : 0;   // only the outer front scarp is jittered (inwards)
        list.push(alongX ? { p: [(a + b) / 2, y, (z0 + z1 - jz) / 2], s: [b - a, 4, z1 - z0 - jz] } : { p: [(x0 + x1) / 2, y, (a + b) / 2], s: [x1 - x0, 4, b - a] });
        a = b;
      }
    }
    const im = instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), list);
    cols.forEach((c, n) => im.setColorAt(n, c)); im.instanceColor.needsUpdate = true;
    hillMeshes.push(im);
    const top = kit.plane(scene, [x1 - x0, z1 - z0], 0xa39a68, [(x0 + x1) / 2, H + 0.03, (z0 + z1) / 2]);
    hillMeshes.push(top);
    solids.push([x0, -1, z0, x1, H, z1]);
  };
  hillPiece(-260, PX0, -320, 0, 3); hillPiece(24, 260, -320, 0, 5); hillPiece(PX0, 24, -320, PZ0, 7);
  // rock chunks and ledges on the outer scarp so it never reads as a flat wall
  {
    const r = rng(41), list = [];
    for (let n = 0; n < 520; n++) { const x = (r() < 0.5 ? -1 : 1) * (25 + r() * 150), y = r() * 31, s = 0.8 + r() * 2.6; list.push({ p: [x, y, -0.3 + r() * 0.8], s: [s * (1 + r()), s * 0.7, s], r: r() * 0.6 }); }
    for (let n = 0; n < 160; n++) { const x = (r() < 0.5 ? -1 : 1) * (42 + r() * 135); list.push({ p: [x, H + 0.3, -1 - r() * 3], s: [1 + r() * 3, 0.8 + r(), 1 + r() * 2], r: r() * 3 }); }
    const ch = instBoxes(scene, kit.mat(0x625850, { roughness: 1 }), list);
    const chB = instBoxes(scene, kit.mat(0x7d7166, { roughness: 1 }), list.filter((_, i) => i % 3 === 0).map(b => ({ p: [b.p[0] + 1, b.p[1] + 1.2, b.p[2] + 0.2], s: b.s.map(v => v * 0.6), r: b.r + 1 })));
    hillMeshes.push(ch, chB);
  }
  // the same texture on the front face of the block that will be carved (hidden once the trenches start)
  const pitFace = [];
  {
    const r = rng(43), list = [];
    for (let n = 0; n < 170; n++) { const s = 0.8 + r() * 2.0; list.push({ p: [-23 + r() * 46, r() * 31, 0.1 + r() * 0.5], s: [s * (1 + r()), s * 0.7, s], r: r() * 0.5 }); }
    const mid = list.filter(b => Math.abs(b.p[0]) < 16.5), side = list.filter(b => Math.abs(b.p[0]) >= 16.5);
    for (const [lst, tag] of [[mid, 'mid'], [side, 'side']]) pitFace.push(...[instBoxes(scene, kit.mat(0x625850, { roughness: 1 }), list), instBoxes(scene, kit.mat(0x8a7d70, { roughness: 1 }), lst.filter((_, i) => i % 2 === 0).map(b => ({ p: [b.p[0] + 0.8, b.p[1] + 1, b.p[2] + 0.3], s: b.s.map(v => v * 0.55), r: b.r + 1 })))].map(m => ((m.userData.tag = tag), m)));
  }
  // boulders along the scarp foot
  const rb = rng(21);
  for (let n = 0; n < 40; n++) { const x = (rb() < 0.5 ? -1 : 1) * (28 + rb() * 120), s = 1 + rb() * 2.5; const m = kit.box(scene, [s * 1.4, s, s], HILL, [x, 0, 1 + rb() * 3]); m.rotation.y = rb() * 3; }

  // ---------------- rock fill cells (the block that gets carved away) ----------------
  const CX = 3, CZ = 3, CY = 3.2, NX = 16, NZ = 28, NY = 10;
  const cells = [];
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) for (let k = 0; k < NY; k++) {
    const x = PX0 + CX * (i + 0.5), z = PZ0 + CZ * (j + 0.5);
    cells.push({ x, z, y0: k * CY, k, trench: i < 2 || i >= NX - 2 || j < 2, jit: ((i * 7 + j * 13 + k * 5) % 5) * 0.16 });
  }
  const fillMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true });
  const fill = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), fillMat, cells.length);
  fill.castShadow = true; fill.receiveShadow = true; fill.frustumCulled = false; scene.add(fill);
  const rcol = rng(13), cBase = new THREE.Color(0x7a6d62);
  cells.forEach((c, n) => fill.setColorAt(n, cBase.clone().multiplyScalar((c.k % 2 ? 0.86 : 1.02) + 0.12 * rcol())));
  fill.instanceColor.needsUpdate = true;

  // ---------------- the temple ----------------
  const TM = buildTemple(kit, scene), TP = TM.parts;
  const templeBoxes = [];
  scene.updateMatrixWorld(true);
  TM.group.traverse(o => { if (o.isMesh && !o.isInstancedMesh) { const b = new THREE.Box3().setFromObject(o); templeBoxes.push({ o, b }); } });

  // interior hall fill (hollowed out in S13)
  const hallCells = [];
  for (let x = -10.5; x <= 10.6; x += 1.5) for (let y = 8.75; y < 16; y += 1.5) for (let z = -39.6; z >= -57; z -= 1.5) {
    if ([-7.5, -2.5, 2.5, 7.5].some(px => Math.abs(px - x) < 1.3) && [-41.5, -46, -50.5, -55].some(pz => Math.abs(pz - z) < 1.3)) continue;
    hallCells.push({ x, y, z });
  }
  const hallFill = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), hallCells.length);
  hallFill.castShadow = false; hallFill.receiveShadow = true; hallFill.frustumCulled = false; scene.add(hallFill);
  const rH = rng(17); hallCells.forEach((c, n) => { c.r = rH(); hallFill.setColorAt(n, new THREE.Color(0x8a7c6f).multiplyScalar(0.75 + 0.4 * rH())); }); hallFill.instanceColor.needsUpdate = true;

  // ---------------- valley: trees, village, people, carts ----------------
  const trees = [];
  const addTree = (x, z, s, y = 0) => { const t = kit.tree(scene, [x, y, z], s); trees.push({ t, b: [x - 1.6 * s, y, z - 1.6 * s, x + 1.6 * s, y + 3.8 * s, z + 1.6 * s] }); return t; };
  const rT = rng(5);
  const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, u = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - ax - u * dx, z - az - u * dz); };
  const freeValley = (x, z) => Math.hypot(x - 35, z - 46) > 11 && segD(x, z, -24, 64, -8, 50) > 7 && segD(x, z, -14, 56, -22, 66) > 7 && !(Math.hypot(x - 0, z - 34) < 16) && !(Math.hypot(x - 52, z - 26) < 19) && !(z < 9) && !(Math.abs(z - 14) < 6 && Math.abs(x) < 120);
  // hook corridor: trees flanking the S0 flight path
  const A0 = V(-48, 0, 86), A1 = V(52, 0, 50);
  for (let u = 0.03; u < 0.8; u += 0.05) {
    const p = A0.clone().lerp(A1, u), d = A1.clone().sub(A0).normalize(), side = V(-d.z, 0, d.x);
    for (const sgn of [-1, 1]) { const off = 7 + rT() * 4, q = p.clone().addScaledVector(side, sgn * off); if (freeValley(q.x, q.z)) addTree(q.x, q.z, 1.3 + rT() * 0.7); }
  }
  for (let n = 0; n < 160; n++) { const x = -150 + rT() * 300, z = 10 + rT() * 140; if (freeValley(x, z) && segD(x, z, -48, 86, 52, 50) > 7 && Math.hypot(x - 35, z - 46) > 11) addTree(x, z, 1.1 + rT() * 0.9); }
  // plateau scrub trees (kept off the pit and the Parthenon pad)
  for (let n = 0; n < 120; n++) { const sd = rT() < 0.5 ? -1 : 1, x = sd * (27.5 + rT() * (sd > 0 ? 3 : 9)), z = -84 + rT() * 82; if (!(x > 0 && z > -30)) addTree(x, z, 0.9 + rT() * 0.5, H); }
  for (let n = 0; n < 260; n++) {
    const x = -130 + rT() * 260, z = -200 + rT() * 196;
    if (x > -27 && x < 27 && z > -87) continue;
    if (x > 28 && x < 104 && z > -88 && z < -2) continue;
    addTree(x, z, 1.0 + rT() * 0.8, H);
  }
  const huts = [];
  const rV = rng(8);
  for (let n = 0; n < 14; n++) { const x = -78 + rV() * 40, z = 26 + rV() * 40; huts.push(hut(kit, scene, x, z, rV() * 3)); solids.push([x - 2, -1, z - 2, x + 2, 5, z + 2]); }
  const villagers = [];
  for (let n = 0; n < 24; n++) villagers.push({ p: kit.person(scene), x0: -70 + rV() * 50, z0: 22 + rV() * 50, a: rV() * 6, r: 3 + rV() * 6, w: (rV() < 0.5 ? -1 : 1) * (0.3 + rV() * 0.3) });
  // ox carts on a dirt track along the scarp
  const carts = [0, 1, 2].map(n => ({ g: oxcart(kit, scene, n !== 1), x0: -90 + n * 40, z: 10 + n * 1.2 }));

  // ---------------- S0 height bar ----------------
  const barMat = kit.mat(0xff4a2e, { unique: true, emissive: 0xff4a2e, emissiveIntensity: 0.3 });
  const bar = kit.rod(scene, [27.5, 0, 2.5], [27.5, 30, 2.5], 0.45, 0, { material: barMat });
  const barCap = kit.box(scene, [3.2, 0.5, 0.5], 0, [27.5, 30, 2.5], { material: barMat });
  const lbl30 = kit.label(scene, '30 m', [27.5, 34.5, 2.5], 4.2);

  // ---------------- S1-S4 naive block temple in the valley ----------------
  const blockMat = kit.mat(0x9c8d80, { unique: true });
  const NC = [0, 34];
  const blocks = [];
  for (let k = 0; k < 6; k++) for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
    if (i > 0 && i < 5 && j > 0 && j < 5) continue;
    blocks.push({ p: [NC[0] - 5 + i * 2, 0.75 + k * 1.5, NC[1] - 5 + j * 2] });
  }
  for (let r = 0; r < 3; r++) { const n = 5 - r * 2; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) blocks.push({ p: [NC[0] - (n - 1) + i * 2, 9.75 + r * 1.5, NC[1] - (n - 1) + j * 2] }); }
  const rBk = rng(3);
  blocks.forEach(b => { b.m = kit.box(scene, [1.95, 1.45, 1.95], 0, [0, 0, 0], { material: blockMat, center: true }); b.m.visible = false; b.r = rBk(); b.src = [30 + rBk() * 14, 4 + rBk() * 22, 0.8]; });
  const NB = blocks.length;
  // S3 hauling cart + crew
  const haul = oxcart(kit, scene, true); haul.visible = false;
  const crew = Array.from({ length: 7 }, () => kit.person(scene)); crew.forEach(p => (p.visible = false));
  const ropeMat = kit.mat(0xd8c49a);
  const ropes = [kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.05, 0, { material: ropeMat }), kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.05, 0, { material: ropeMat })];
  ropes.forEach(r => (r.visible = false));
  const HC0 = V(36, 0, 13), HC1 = V(22, 0, 25), HD = HC1.clone().sub(HC0).normalize(), HS = V(HD.z, 0, -HD.x).multiplyScalar(-1);
  const heavy = kit.bubble(scene, 'Heavy!', [0, 0, 0], 1.5); heavy.visible = false;

  // ---------------- S5 outline traced on the hill top ----------------
  const chalkMat = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.7 });
  const lines = [];
  const rect = (x0, z0, x1, z1) => lines.push([x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]);
  rect(-24, 0, 24, -84); rect(-18, -1, 18, -78); rect(-14.5, -36, 14.5, -76); rect(-5, -18, 5, -28); rect(-9, -59, 9, -75);
  const chalk = lines.map(([x0, z0, x1, z1]) => kit.rod(scene, [x0, H + 0.25, z0], [x1, H + 0.25, z1], 0.22, 0, { material: chalkMat }));

  // ---------------- S6-S10 workers, dust, arrow ----------------
  const trenchCrew = [[-21, -20], [-21, -50], [-21, -70], [21, -22], [21, -48], [21, -68], [-8, -81], [8, -81]].map(([x, z]) => ({ p: kit.person(scene), x, z }));
  const rimCrew = [[15.6, -4], [14.8, -8], [15.8, -19], [14.6, -23], [15.4, -28], [12.5, -11], [13, -17]].map(([x, z]) => ({ p: kit.person(scene), x, z }));
  const lbl3 = kit.label(scene, '3 TRENCHES', [0, 0, 0], 4.0); lbl3.visible = false;
  const carvers = [[-16, -10], [16, -10], [-16, -33], [16, -33], [-16.5, -55], [16.5, -55], [-16.5, -72], [16.5, -72], [-9, -13], [9, -13], [-4, -45], [4, -66], [10, -22], [13, -25], [8, -27], [15, -29], [11, -31], [6, -24], [14, -21], [9, -34]].map(([x, z], n) => ({ p: kit.person(scene), x, z, early: n >= 12 }));
  const dustMat = kit.mat(0xd9cbbb, { unique: true });
  const ND = 90, dust = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), dustMat, ND); dust.castShadow = false; dust.frustumCulled = false; scene.add(dust);
  const rD = rng(31), dustP = Array.from({ length: ND }, (_, n) => ({ c: n % 12, ph: rD(), vx: (rD() - 0.5) * 3, vz: (rD() - 0.5) * 3 }));
  const arrow = new THREE.Group(); scene.add(arrow);
  kit.rod(arrow, [0, 1.6, 0], [0, 6, 0], 0.4, 0, { material: barMat });
  const head = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.2, 10), barMat); head.rotation.x = Math.PI; head.position.y = 0.9; arrow.add(head);
  const lblTop = kit.label(scene, 'TOP DOWN', [0, 0, 0], 3.0);
  [arrow, lblTop].forEach(o => (o.visible = false));
  // S7 chunk + short scaffold in the trench
  const chunk = kit.box(scene, [2.6, 2.0, 2.8], 0, [0, 0, 0], { material: kit.mat(0x7a6d62), center: true }); chunk.visible = false;
  const chiseler = kit.person(scene, [15.9, H - 0.3, -29.5]); chiseler.visible = false;
  const lblUndo = kit.label(scene, 'NO UNDO', [21, H + 1.5, -34], 2.6, { color: '#ff4a2e', stroke: '#ffffff' }); lblUndo.visible = false;
  const scaffold = new THREE.Group(); scene.add(scaffold); scaffold.visible = false;
  const woodM = kit.mat(0x8a6040);
  for (const z of [-16, -20, -24]) for (const x of [19.6, 22.4]) kit.rod(scaffold, [x, 0, z], [x, 10, z], 0.12, 0, { material: woodM });
  for (let y = 2.5; y <= 10; y += 2.5) for (const x of [19.6, 22.4]) kit.rod(scaffold, [x, y, -16], [x, y, -24], 0.1, 0, { material: woodM });

  // ---------------- S11 rubble pile ----------------
  const RP = V(52, 0, 26);
  const pile = new THREE.Mesh(new THREE.ConeGeometry(16, 10, 9, 2), kit.mat(0x7d7066, { roughness: 1 }));
  pile.geometry.translate(0, 5, 0); pile.position.copy(RP); pile.castShadow = true; pile.receiveShadow = true; scene.add(pile);
  const NBo = 50, boulders = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.7, 0), kit.mat(0x6c6058), NBo); boulders.castShadow = true; boulders.frustumCulled = false; scene.add(boulders);
  const rBo = rng(66), bouP = Array.from({ length: NBo }, () => ({ a: rBo() * 6.28, ph: rBo(), s: 0.6 + rBo() * 1.1 }));
  const porters = Array.from({ length: 12 }, (_, n) => { const p = kit.person(scene); kit.box(p, [0.8, 0.35, 0.8], 0x6c6058, [0, 1.75, 0]); return { p, ph: n / 12 }; });
  const PA = V(18, 0, 5), PB = V(40, 0, 24);
  const lbl200 = kit.label(scene, '200,000 t', [52, 19, 26], 5.0); lbl200.visible = false;

  // ---------------- S13-S16 labels, Gus ledge ----------------
  const lbl16 = kit.label(scene, '16 PILLARS', [4, 22.5, -48], 2.6); lbl16.visible = false;
  const lblBridge = kit.label(scene, 'STONE BRIDGE', [0, 12.5, -12], 2.0); lblBridge.visible = false;
  const lblEle = kit.label(scene, 'LIFE-SIZE', [-13, 6.0, -31], 1.4); lblEle.visible = false;
  const ledge = kit.box(scene, [3.2, 1, 3.2], 0, [19, 0, -13], { material: kit.mat(0x8f8173, { unique: true }) });
  const ledgeCrew = [kit.person(scene, [17, 0, -10.6]), kit.person(scene, [21.2, 0, -11])];
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const hey = kit.bubble(scene, 'Hey!', [0, 0, 0], 1.2); hey.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1.0); nextB.visible = false;

  // ---------------- S17 Parthenons, modern context ----------------
  const parths = [48, 82].map(x => { const p = parthenon(kit, scene); p.position.set(x, H, -45); p.visible = false; return p; });
  const lblParth = kit.label(scene, '2x PARTHENON', [65, 64, -45], 6.5); lblParth.visible = false;
  kit.box(scene, [400, 0.06, 7], 0x8d8a84, [0, 0, 14]);
  const traffic = [];
  for (let n = 0; n < 8; n++) { const g = n % 4 === 1 ? bus(kit, scene, [0xf2c14e, 0x4f8fd6][n % 2]) : kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7]); traffic.push({ g, x0: -150 + n * 40, dir: n % 2 ? 1 : -1 }); }
  const visitors = Array.from({ length: 34 }, (_, n) => ({ p: kit.person(scene), n }));
  const title = kit.label(scene, 'KAILASA TEMPLE', [0, 50, -48], 7.0); title.visible = false;
  const sub = kit.label(scene, 'Ellora · India', [0, 33, -48], 4.2); sub.visible = false;

  // ---------------- timing helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const Ltr = t => lerp(H, 0, prog(t, T0(6) + 0.3, D(6) - 0.7, ease.linear));
  const L = t => {
    if (t < T0(9) + 0.4) return H;
    if (t < T0(10)) return lerp(H, H - CY, prog(t, T0(9) + 0.4, D(9) - 0.8, ease.inOut));
    return lerp(H - CY, 0, prog(t, T0(10), D(10) - 0.3, ease.linear));
  };
  const cellTop = (c, t) => (c.trench ? Math.min(Ltr(t), L(t)) : L(t));
  const dm = new THREE.Object3D();
  let lastFillKey = '';
  const tHollow = c => T0(13) + 0.15 + ((-38.5 - c.z) / 19) * (D(13) - 1.6) + c.r * 0.35;
  const tCut = at(/^carvers/i, T0(16)) ?? T0(16) + 2.8;
  const aTwice = at(/^twice/i, T0(17)) ?? T0(17) + 3.2;
  let goldK = 0;

  // ---------------- timeline ----------------
  on(t => {
    goldK = prog(t, T0(18) - 0.2, 1.4);
    setGolden(goldK);
    sun.target.position.set(0, 0, -30); sun.position.set(120 + 60 * goldK, 200 - 90 * goldK, 140);

    pitFace.forEach(m => (m.visible = m.userData.tag === 'mid' ? t < T0(9) + 0.4 : t < T0(6)));
    // fill cells
    const Lt = L(t), Lr = Ltr(t), key = Lt.toFixed(3) + '|' + Lr.toFixed(3) + (t >= T0(7));
    if (key !== lastFillKey) {
      lastFillKey = key;
      cells.forEach((c, n) => {
        const top = cellTop(c, t), h = clamp(top - c.y0 - ((top < H - 0.01 || (t >= T0(7) && !c.trench)) && top > 0.01 ? c.jit : 0), 0, CY);
        dm.position.set(c.x, c.y0 + h / 2, c.z); dm.rotation.set(0, 0, 0); dm.scale.set(h > 0.01 ? CX : 0, Math.max(h, 1e-4), h > 0.01 ? CZ : 0); dm.updateMatrix(); fill.setMatrixAt(n, dm.matrix);
      });
      fill.instanceMatrix.needsUpdate = true;
    }
    // hall interior
    const cut = t >= T0(13) && t < T0(14);
    TP.rightWall.visible = !cut; TP.reliefR.visible = !cut; TP.porchR.forEach(m => (m.visible = !cut));
    hallCells.forEach((c, n) => {
      const k = t < T0(13) ? 0 : prog(t, tHollow(c), 0.35, ease.in), s = k >= 0.999 ? 0 : 1 - k;
      dm.position.set(c.x + k * 10, c.y + k * 3 - k * k * 9, c.z + k * 2); dm.rotation.set(k * 4, k * 3, 0); dm.scale.setScalar(Math.max(1e-4, s)); dm.updateMatrix(); hallFill.setMatrixAt(n, dm.matrix);
    });
    hallFill.instanceMatrix.needsUpdate = true;

    // valley life
    villagers.forEach((v, n) => { const a = v.a + v.w * t; v.p.position.set(v.x0 + Math.cos(a) * v.r, Math.abs(Math.sin(t * 8 + n)) * 0.08, v.z0 + Math.sin(a) * v.r); });
    carts.forEach((c, n) => { const x = c.x0 + ((t * 2.2 + n * 13) % 60); c.g.position.set(x, 0, c.z); c.g.userData.walk(t); });

    // S0 height bar
    const bk = prog(t, 0.5, 1.6, ease.out);
    kit.growRod(bar, t < T0(1) ? bk : 0); barCap.visible = t < T0(1) && bk > 0.98;
    const a30 = at(/^30/) ?? 1.6;
    vis(lbl30, t, a30, T0(1)); if (lbl30.visible) pop(lbl30, t, a30);

    // S1-S4 naive temple
    blocks.forEach((b, n) => {
      const ta = T0(1) + 0.1 + (n / NB) * (D(1) - 0.7), k = prog(t, ta, 0.6, ease.inOut);
      const fly = prog(t, T0(4) + 0.05 + b.r * 0.3, 0.75, ease.out);
      b.m.visible = t >= ta && t < T0(5) + 0.2 && fly < 0.98;
      if (!b.m.visible) return;
      const P = b.p, s = b.src, arc = Math.sin(k * Math.PI) * 10;
      const wob = t >= T0(2) && t < T0(4) ? Math.sin(t * 15 + P[1]) * 0.06 * P[1] / 10 : 0;
      b.m.position.set(lerp(s[0], P[0], k) + wob + fly * (P[0] - NC[0]) * 3, lerp(s[1], P[1], k) + arc + fly * (8 + b.r * 18) - fly * fly * 14, lerp(s[2], P[2], k) + fly * (P[2] - NC[1]) * 3);
      b.m.rotation.set(fly * 4 * b.r, fly * 3 + (1 - k) * 2 * b.r, wob * 0.5);
    });
    // S2-S3 hauling
    const haulOn = t >= T0(2) && t < T0(4);
    haul.visible = haulOn; crew.forEach(p => (p.visible = haulOn)); ropes.forEach(r => (r.visible = haulOn));
    if (haulOn) {
      const k = clamp((t - T0(2)) / (T0(4) - T0(2))), jerk = Math.abs(Math.sin(t * 6)) * 0.35;
      const c = HC0.clone().lerp(HC1, k * 0.85 + jerk * 0.03);
      haul.position.copy(c); haul.rotation.y = Math.atan2(-HD.z, HD.x); haul.userData.walk(t * 0.6); haul.rotation.z = Math.sin(t * 9) * 0.015;
      crew.forEach((p, n) => { const q = c.clone().addScaledVector(HD, 6 + Math.floor(n / 2) * 1.6).addScaledVector(HS, (n % 2 ? 0.9 : -0.9)); p.position.set(q.x, Math.abs(Math.sin(t * 7 + n)) * 0.12, q.z); p.rotation.set(Math.sin(t * 7 + n) * 0.1, 0, 0); p.rotateOnWorldAxis(V(HS.x, 0, HS.z), 0.35); });
      for (const [r, sg] of [[ropes[0], 1], [ropes[1], -1]]) { const a = c.clone().addScaledVector(HD, 4.0).addScaledVector(HS, sg * 0.55).setY(1.3), b = c.clone().addScaledVector(HD, 6 + 3 * 1.6).addScaledVector(HS, sg * 0.9).setY(1.0); r.position.copy(a); r.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); r.scale.y = a.distanceTo(b); }
      heavy.position.copy(c).add(V(0, 3.4, 0)); vis(heavy, t, T0(3) + 1.2, T0(4)); if (heavy.visible) pop(heavy, t, T0(3) + 1.2);
    } else heavy.visible = false;

    // S5 outline
    chalk.forEach((c, n) => kit.growRod(c, t >= T0(5) && t < T0(7) ? clamp(prog(t, T0(5) + 0.1, D(5) - 0.3, ease.linear) * chalk.length - n) : 0));

    // S6 trench crews
    const trOn = t >= T0(6) && t < T0(8);
    trenchCrew.forEach((w, n) => { w.p.visible = trOn; w.p.position.set(w.x, Lr + Math.abs(Math.sin(t * 9 + n)) * 0.15, w.z); w.p.rotation.z = Math.sin(t * 10 + n) * 0.18; });
    rimCrew.forEach((w, n) => { w.p.visible = t >= T0(7) && t < T0(8); w.p.position.set(w.x, H - 0.3 + Math.abs(Math.sin(t * 9 + n)) * 0.15, w.z); w.p.rotation.z = Math.sin(t * 11 + n) * 0.2; });
    const a3 = at(/^three/i, T0(6)) ?? T0(6) + 1.0;
    lbl3.position.set(30, H + 13, -30); vis(lbl3, t, a3, T0(7)); if (lbl3.visible) pop(lbl3, t, a3);

    // S7 chunk + scaffold
    scaffold.visible = t >= T0(7) && t < T0(8);
    const ct = at(/^cut/i, T0(7)) ?? T0(7) + 3.0, ck = prog(t, ct - 0.7, 1.3, ease.in);
    chunk.visible = t >= T0(7) && t < T0(8);
    chunk.position.set(17.3 + ck * 3.2, H - 1.0 - ck * (H - 2.0), -31 - ck * 2); chunk.rotation.set(ck * 3, 0, -ck * 2.5);
    chiseler.visible = t >= T0(7) && t < T0(8); chiseler.rotation.z = Math.sin(t * 14) * 0.15;
    vis(lblUndo, t, ct, T0(8)); if (lblUndo.visible) pop(lblUndo, t, ct);

    // S8-S10 carvers on the top surface + dust
    const carving = t >= T0(8) && t < T1(10);
    carvers.forEach((c, n) => { c.p.visible = carving && !(c.early && t >= T0(10)); c.p.position.set(c.x, Lt + Math.abs(Math.sin(t * 9 + n * 1.3)) * 0.15, c.z); c.p.rotation.z = Math.sin(t * 9 + n) * 0.18; });
    dust.visible = (t >= T0(6) && t < T0(8)) || carving;
    if (dust.visible) {
      dustP.forEach((d, n) => {
        const u = (t * 0.9 + d.ph) % 1;
        let x, y, z;
        if (t < T0(7)) { const w = trenchCrew[d.c % trenchCrew.length]; x = w.x + d.vx * u; y = Lr + 0.5 + u * 5; z = w.z + d.vz * u; }
        else if (t < T0(8)) { const w = rimCrew[d.c % rimCrew.length]; x = w.x + d.vx * u; y = H + 0.3 + u * 3.5; z = w.z + d.vz * u; }
        else { const c = carvers[t < T0(10) ? 12 + (d.c % 8) : d.c]; x = c.x + d.vx * u * 1.5; y = Lt + 0.5 + u * 4; z = c.z + d.vz * u * 1.5; }
        dm.position.set(x, y, z); dm.rotation.set(u * 5, u * 3, 0); dm.scale.setScalar(1 - u * 0.7); dm.updateMatrix(); dust.setMatrixAt(n, dm.matrix);
      });
      dust.instanceMatrix.needsUpdate = true;
    }
    arrow.visible = t >= T0(9) && t < T0(10); arrow.position.set(11, Lt + 3 + 3 * (1 - ((t - T0(9)) * 0.9 % 1)), -26);
    lblTop.position.set(11, H + 8.5, -26); vis(lblTop, t, T0(9) + 0.5, T0(10)); if (lblTop.visible) pop(lblTop, t, T0(9) + 0.5);

    // S11 rubble
    const pk = lerp(0.12, 1, prog(t, T0(6), T1(11) - T0(6) - 0.5, ease.out));
    pile.visible = t >= T0(6) && t < T0(17); pile.scale.set(pk, pk, pk);
    const rubOn = t >= T0(11) && t < T0(12);
    boulders.visible = rubOn; porters.forEach(p => (p.p.visible = rubOn));
    if (rubOn) {
      bouP.forEach((b, n) => { const u = (b.ph + t * 0.7) % 1, r = 16 * pk * u, y = 10 * pk * (1 - u); dm.position.set(RP.x + Math.cos(b.a) * r, y + 0.6, RP.z + Math.sin(b.a) * r); dm.rotation.set(u * 9, u * 7, 0); dm.scale.setScalar(b.s); dm.updateMatrix(); boulders.setMatrixAt(n, dm.matrix); });
      boulders.instanceMatrix.needsUpdate = true;
      porters.forEach((p, n) => { const u = (p.ph + t * 0.12) % 1, back = u > 0.5, k = back ? (1 - u) * 2 : u * 2; const q = PA.clone().lerp(PB, k).add(V((n % 3 - 1) * 1.2, 0, back ? 2 : -1)); p.p.position.set(q.x, Math.abs(Math.sin(t * 8 + n)) * 0.1, q.z); p.p.rotation.y = back ? 2.4 : -0.7; });
    }
    const a200 = at(/^200/) ?? T0(11) + 2.6;
    vis(lbl200, t, a200, T0(12)); if (lbl200.visible) pop(lbl200, t, a200);

    // S13 / S15 labels
    const a16 = at(/^16/) ?? T0(13) + 3.5;
    vis(lbl16, t, a16, T0(14)); if (lbl16.visible) pop(lbl16, t, a16);
    const aBr = at(/^bridges/i) ?? T0(15) + 1.0, aEl = at(/^elephants/i) ?? T0(15) + 3.2;
    vis(lblBridge, t, aBr, aEl - 0.1); if (lblBridge.visible) pop(lblBridge, t, aBr);
    vis(lblEle, t, aEl, T0(16)); if (lblEle.visible) pop(lblEle, t, aEl);
    TP.elephants.forEach(e => e.userData.swing(t));

    // S16 Gus on the ledge that becomes courtyard
    ledge.visible = t >= T1(10) && t < T0(17);
    const lh = lerp(6, 0.05, prog(t, tCut, 1.1, ease.inOut));
    ledge.scale.y = Math.max(0.01, lh); ledge.position.y = lh / 2;
    ledgeCrew.forEach((p, n) => { p.visible = t >= T0(16) && t < T0(17); p.rotation.z = Math.sin(t * 13 + n * 2) * 0.2; });
    let gusOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gusOn = true; gus.scale.setScalar(1.0);
      const land = prog(t, T0(16), 0.9, ease.out), lift = prog(t, tCut + 0.15, 0.6, ease.out), away = prog(t, tCut + 1.3, 1.6, ease.in);
      const y = lift <= 0 ? lh + (1 - land) * 4 : Math.max(lh, lerp(6, 8.6, lift)) + away * 5;
      gus.position.set(19 - (1 - land) * 4 + away * 2, y + away * 3, -13 + (1 - land) * 6 - away * 7);
      gus.rotation.set(0, 2.2 - away * 1.2, lift > 0 && away < 0.02 ? Math.sin(t * 6) * 0.1 : 0);
      gus.userData.flap(t, land < 0.98 || lift > 0.02);
    } else if (t >= T0(19)) {
      gusOn = true; gus.scale.setScalar(1.4); const k = prog(t, T0(19), 0.9, ease.out), p = TP.top;
      gus.position.set(p.x + lerp(-6, 0, k), p.y + lerp(5, 0, k), p.z + lerp(5, 0, k)); gus.rotation.set(0, 0.9 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    hey.position.copy(gus.position).add(V(0.3, 1.6, 0)); vis(hey, t, tCut + 0.4, T0(17)); if (hey.visible) pop(hey, t, tCut + 0.4);
    nextB.position.copy(gus.position).add(V(0.2, 2.0, 0)); vis(nextB, t, T0(19) + 0.8, 1e9); if (nextB.visible) pop(nextB, t, T0(19) + 0.8);

    // S17 Parthenons
    parths.forEach((p, n) => { const k = prog(t, aTwice - 0.5 + n * 0.45, 0.5, ease.back); p.visible = t >= aTwice - 0.5 + n * 0.45 && t < T0(18); p.scale.set(1, Math.max(0.01, k), 1); });
    const aPa = at(/^parthenon/i, T0(17)) ?? aTwice + 0.8;
    vis(lblParth, t, aPa, T0(18)); if (lblParth.visible) pop(lblParth, t, aPa);

    // modern finale: traffic and visitors
    const modern = t >= T0(17);
    traffic.forEach((c, n) => { c.g.visible = modern; const x = ((c.x0 + c.dir * t * 9) % 320 + 480) % 320 - 160; c.g.position.set(x, 0, 14 + c.dir * 1.6); c.g.rotation.y = c.dir > 0 ? 0 : Math.PI; });
    visitors.forEach((v, n) => {
      v.p.visible = modern;
      if (!modern) return;
      const sp = 0.6 + (n % 5) * 0.1;
      if (n < 6) { const u = ((t * sp * 0.1 + n / 6) % 1); v.p.position.set((n % 2 ? 0.6 : -0.6), 8, lerp(-6, -36, u)); }            // on the bridges
      else if (n < 26) { const a = n * 0.7 + t * 0.06 * (n % 2 ? 1 : -1), x = (n % 2 ? 1 : -1) * (17 + (n % 3)), z = -10 - ((n * 7.3 + t * sp) % 66); v.p.position.set(x, 0, z); }
      else { const u = ((t * sp * 0.08 + n / 8) % 1); v.p.position.set(-30 + u * 30 + (n % 3), 0, lerp(13, 2, u)); }
      v.p.position.y += Math.abs(Math.sin(t * 8 + n)) * 0.08;
    });
    vis(title, t, T0(18) + 0.5, T0(19)); if (title.visible) pop(title, t, T0(18) + 0.5);
    vis(sub, t, T0(18) + 1.0, T0(19)); if (sub.visible) pop(sub, t, T0(18) + 1.0);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const follow = [];
  const fshot = (t0, fn, extra = {}) => { const s = { t0, from: fn(t0), to: fn(t0), push: 0, drift: 0, ...extra }; s.fn = fn; follow.push(s); return s; };
  const haulCam = t => { const k = clamp((t - T0(2)) / (T0(4) - T0(2))), c = HC0.clone().lerp(HC1, k * 0.85); return { pos: c.clone().addScaledVector(HS, 7).addScaledVector(HD, lerp(-4, 8, k)).setY(lerp(2.4, 4.6, k)).toArray(), look: c.clone().addScaledVector(HD, 4.5).setY(1.6).toArray() }; };
  dir.add({ t0: 0, from: { pos: [-48, 3.0, 86], look: [-20, 5, 52] }, to: { pos: [52, 17, 50], look: [25, 21, 0] }, ease: ease.linear, push: 0, drift: 0.25 })   // S0 swoop to the scarp + bar
    .add({ t0: T0(1), from: { pos: [-22, 8, 62], look: [10, 7, 24] }, to: { pos: [-10, 5, 52], look: [14, 8, 22] }, push: 0.05, drift: 0.4 })                 // S1 blocks out of the hill
    .add(fshot(T0(2), haulCam))                                                                                                                               // S2-S3 hauling
    .add({ t0: T0(4), from: { pos: [-12, 7, 54], look: [0, 7, 34] }, to: { pos: [-20, 13, 64], look: [0, 9, 34] }, ease: ease.linear, push: 0, drift: 0.35 })  // S4 burst
    .add({ t0: T0(5), from: { pos: [-46, 56, -4], look: [0, 30, -42] }, to: { pos: [-24, 48, 10], look: [4, 28, -42] }, ease: ease.linear, push: 0, drift: 0.25 })  // S5 plateau + outline
    .add({ t0: T0(6), from: { pos: [46, 60, 26], look: [0, 16, -45] }, to: { pos: [36, 50, 20], look: [12, 14, -42] }, push: 0, drift: 0.2 })             // S6 trenches
    .add({ t0: T0(7), from: { pos: [8.5, H + 3.6, -1], look: [26, H - 3, -14] }, to: { pos: [10, H + 3.0, -22], look: [23, H - 4, -37] }, ease: ease.linear, push: 0, drift: 0 })       // S7 chunk
    .add(fshot(T0(8), t => { const k = ease.cruise(clamp((t - T0(8)) / (T1(9) - T0(8)))), y = L(t); return { pos: [lerp(21, 4, k), y + lerp(5.5, 3.6, k), lerp(-14, -19, k)], look: [lerp(11, 12, k), y + 0.5, lerp(-28, -30, k)] }; }))           // S8-S9 top-down
    .add({ t0: T0(10), orbit: { center: [0, 12, -42], radius: 60, radius2: 50, height: 28, height2: 22, a0: 0.75, a1: -0.4, lookY: 0 }, ease: ease.linear, push: 0, drift: 0 })  // S10 layers
    .add({ t0: T0(11), from: { pos: [31, 3, 45], look: [50, 5, 25] }, to: { pos: [39, 6, 48], look: [54, 7, 26] }, push: 0.06, drift: 0.35 })               // S11 rubble
    .add(fshot(T0(12), t => { const k = ease.cruise(clamp((t - T0(12)) / D(12))), z = lerp(5, -26, k), y = 18; return { pos: [2.2 * Math.sin(k * 3.5), y, z], look: [0, lerp(10.5, 17, k), lerp(-40, -52, k)] }; }))           // S12 push to the door
    .add({ t0: T0(13), from: { pos: [18, 14, -36], look: [4, 11.5, -44] }, to: { pos: [17.5, 12.5, -58], look: [2, 12, -50] }, ease: ease.linear, push: 0, drift: 0.3 })        // S13 hall cutaway
    .add({ t0: T0(14), from: { pos: [-15, 14.5, 7], look: [0, 8, -12] }, to: { pos: [-19.5, 4.8, -22], look: [-13, 2.4, -31] }, ease: ease.linear, push: 0, drift: 0.1 })  // S14-S15 courtyard
    .add(fshot(T0(16), t => { const k = clamp((t - T0(16)) / D(16)), a = lerp(-1.35, -0.25, k), g = gus.visible ? gus.position : V(19, 6, -13); return { pos: [19 + Math.sin(a) * 6.2, lerp(6.5, 9.5, k), -13 + Math.cos(a) * 6.2], look: [lerp(19, g.x, 0.7), lerp(4.8, g.y + 0.5, 0.8), lerp(-13, g.z, 0.7)] }; }))     // S16 Gus
    .add({ t0: T0(17), from: { pos: [30, 42, 6], look: [0, 12, -45] }, to: { pos: [62, 82, 42], look: [40, 26, -45] }, push: 0, drift: 0.15 })                 // S17 Parthenons
    .add({ t0: T0(18), from: { pos: [-34, 42, 28], look: [0, 15, -45] }, to: { pos: [-14, 36, 34], look: [0, 17, -45] }, ease: ease.inOut, push: 0.06, drift: 0.3 })  // S18 hero
    .add({ t0: T0(19), orbit: { center: [0, 30.4, -67], radius: 10, height: 1.6, a0: 0.2, a1: 1.2, lookY: 0 }, ease: ease.linear, push: 0, drift: 0 });   // S19 Gus on top
  on(t => { for (const s of follow) if (t >= s.t0 - 1e-6) { const r = s.fn(t); s.from = r; s.to = r; } });

  dir.punch([at(/^30/), T0(2), T0(4), T0(7) + 0.2, T0(12) + 0.15, at(/^rooms/i), at(/^three/i, T0(6)), at(/^final/i, T0(7)), T0(8), at(/^200/), at(/^16/), T0(14), tCut + 0.4, aTwice, T0(18) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sfx
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/^30/), T0(3) + 1.2, at(/^three/i, T0(6)), at(/^cut/i, T0(7)), T0(9) + 0.5, at(/^200/), at(/^16/), at(/^bridges/i), at(/^elephants/i), tCut + 0.4, at(/^parthenon/i, T0(17)), T0(18) + 0.5, T0(19) + 0.8].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  for (let i = 0; i < 6; i++) sfx.push({ t: T0(1) + 0.6 + i * 0.6, type: 'thud' });
  sfx.push({ t: T0(4), type: 'ding' }, { t: (at(/^cut/i, T0(7)) ?? T0(7) + 3) + 0.5, type: 'thud' }, { t: tCut, type: 'thud' }, { t: T0(14), type: 'ding' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- automatic checks (logged to the console) ----------------
  // camera inside solid, flat frames, labels in the caption band (42-58% height), Gus in band on the last shot, label overlaps
  const update = t => updaters.forEach(f => f(t));
  const inBox = (p, b, m = 0.5) => p.x > b[0] - m && p.x < b[3] + m && p.y > b[1] - m && p.y < b[4] + m && p.z > b[2] - m && p.z < b[5] + m;
  const rayc = new THREE.Raycaster(), flatSet = new Set([...hillMeshes, fill]);
  const sprites = []; scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) sprites.push(o); });
  const screenBox = o => {
    const c = o.center, up = V(0, 1, 0).applyQuaternion(camera.quaternion), rt = V(1, 0, 0).applyQuaternion(camera.quaternion), p = o.getWorldPosition(V(0, 0, 0));
    let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9;
    for (const [sx, sy] of [[-c.x, -c.y], [1 - c.x, -c.y], [-c.x, 1 - c.y], [1 - c.x, 1 - c.y]]) { const q = p.clone().addScaledVector(rt, sx * o.scale.x).addScaledVector(up, sy * o.scale.y).project(camera); const fy = (1 - q.y) / 2, fx = (q.x + 1) / 2; y0 = Math.min(y0, fy); y1 = Math.max(y1, fy); x0 = Math.min(x0, fx); x1 = Math.max(x1, fx); }
    return { x0, x1, y0, y1 };
  };
  const issues = [];
  const report = (k, msg) => issues.push(msg);
  for (let t = 0; t < timing.duration; t += 0.1) {
    update(t); dir.apply(t); camera.updateMatrixWorld(); scene.updateMatrixWorld();
    const p = camera.position;
    if (p.y < 0.6) report('g', `t=${t.toFixed(1)} camera below ground`);
    for (const b of solids) if (inBox(p, b)) report('h', `t=${t.toFixed(1)} camera inside hill/hut`);
    const Lt = L(t);
    cells.forEach(c => { const top = cellTop(c, t); if (top > c.y0 + 0.01 && inBox(p, [c.x - CX / 2, c.y0, c.z - CZ / 2, c.x + CX / 2, top, c.z + CZ / 2], 0.6)) report('f', `t=${t.toFixed(1)} camera inside rock fill`); });
    for (const { o, b } of templeBoxes) if (o.visible && b.distanceToPoint(p) < 0.5) report('t', `t=${t.toFixed(1)} camera inside temple part`);
    for (const tr of trees) if (tr.t.visible && inBox(p, tr.b, 1.5)) tr.t.visible = false;   // drop any tree the camera would brush
    // flat frame: 9 rays; flag if >= 8 hit plain hill/fill within 30 m
    let flat = 0;
    for (const gx of [-0.7, 0, 0.7]) for (const gy of [-0.7, 0, 0.7]) {
      rayc.setFromCamera(new THREE.Vector2(gx, gy), camera); rayc.far = 30;
      const h = rayc.intersectObjects([fill, ...hillMeshes, ...templeBoxes.map(x => x.o), ...TP.gallery, ledge], false)[0];
      if (h && flatSet.has(h.object)) flat++;
    }
    if (flat >= 8) report('fl', `t=${t.toFixed(1)} flat frame (${flat}/9 rays on plain rock)`);
    // labels
    const vs = sprites.filter(o => { let v = o.visible, q = o.parent; while (v && q) { v = q.visible; q = q.parent; } return v && o.scale.x > 0.05; });
    const boxes = vs.map(o => ({ o, b: screenBox(o) })).filter(x => x.b.x1 > 0 && x.b.x0 < 1 && x.b.y1 > 0 && x.b.y0 < 1);
    for (const { o, b } of boxes) if (b.y1 > 0.42 && b.y0 < 0.58) report('band', `t=${t.toFixed(1)} label in caption band y=${b.y0.toFixed(2)}-${b.y1.toFixed(2)} pos=${o.position.toArray().map(v => v.toFixed(0))}`);
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const A = boxes[i].b, B2 = boxes[j].b, gap = Math.max(A.y1 - A.y0, B2.y1 - B2.y0); if (A.x0 < B2.x1 && B2.x0 < A.x1 && A.y0 < B2.y1 + gap && B2.y0 < A.y1 + gap) report('ov', `t=${t.toFixed(1)} labels too close`); }
    if (t >= T0(19) && gus.visible) { const gp = gus.getWorldPosition(V(0, 0, 0)); const a = gp.clone().project(camera), b = gp.clone().add(V(0, 1.8, 0)).project(camera); const y0 = (1 - Math.max(a.y, b.y)) / 2, y1 = (1 - Math.min(a.y, b.y)) / 2; if (y1 > 0.42 && y0 < 0.58) report('gus', `t=${t.toFixed(1)} Gus in caption band ${y0.toFixed(2)}-${y1.toFixed(2)}`); }
  }
  [...new Set(issues)].forEach(m => console.error('CHECK ' + m));
  console.error(`kailasa: ${cells.length} fill cells, ${hallCells.length} hall cells, ${NB} naive blocks, ${trees.length} trees, ${issues.length} check issues`);
  return { director: dir, update, sfx };
}
