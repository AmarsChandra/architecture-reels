// Santa Justa Lift — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Baixa (low town) at y = 0. Carmo hilltop at y = HY, west of x = -29.
// The lift tower stands at the origin; the walkway runs west from its top (x = -4) to the hill edge (x = -29).
import { Geo, Windows, tram, withFollow, withBandGuard } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, DUR = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;

  const HY = 32, TW = 3.8, TH = 45;           // hill height, tower half-width, tower height
  const RISE = HY / 44;                        // 44 steps of 2 m on the stair street
  const stepY = x => (x > -29 ? 0 : x < -117 ? HY : (Math.min(43, Math.floor((-29 - x) / 2)) + 1) * RISE);
  const solids = [];                           // [Box3, activeFn?] for the camera clip check
  const solid = (x0, y0, z0, x1, y1, z1, active) => solids.push([new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)), active]);
  const win = new Windows();
  const PASTEL = [0xf2d58a, 0xeab5a0, 0xf3eee3, 0xb9cfe0, 0xe9c9a0, 0xd9e3c4];

  // ---------------- ground ----------------
  kit.plane(scene, [2400, 2400], 0xd8cdb8, [0, -0.05, 0]);
  const rails = new Geo();
  for (const x of [9.0, 10.6, 13.4, 15.0]) rails.box([0.18, 0.08, 300], [x, 0.02, 0]);
  rails.mesh(scene, kit.mat(0x6c6c6c), false);

  // ---------------- Pombaline block ----------------
  const r = rng(1902);
  function block(x0, x1, z0, z1, h, y0 = 0, color, faces = 'xXzZ') {
    const c = color ?? PASTEL[Math.floor(r() * PASTEL.length)];
    kit.box(scene, [x1 - x0, h, z1 - z0], c, [(x0 + x1) / 2, y0, (z0 + z1) / 2]);
    kit.box(scene, [x1 - x0 + 0.5, 0.6, z1 - z0 + 0.5], 0xf7f3ea, [(x0 + x1) / 2, y0 + h - 0.6, (z0 + z1) / 2]);
    kit.box(scene, [x1 - x0 - 1.4, 1.6, z1 - z0 - 1.4], 0xc4673f, [(x0 + x1) / 2, y0 + h, (z0 + z1) / 2]);
    if (y0 === 0) kit.box(scene, [x1 - x0 + 0.12, 3.2, z1 - z0 + 0.12], 0x8f8578, [(x0 + x1) / 2, 0, (z0 + z1) / 2]);
    win.onBox(x0, x1, z0, z1, y0 + (y0 === 0 ? 2.4 : 0), y0 + h - 0.6, faces);
    solid(x0, y0 - 1, z0, x1, y0 + h + 1.6, z1);
  }
  // Baixa grid east of Rua do Ouro (x 6..18) and the row west of it
  const ZB = [[7, 38], [52, 84], [94, 126], [-38, -7], [-84, -52], [-126, -94]];
  for (const [x0, x1] of [[18, 52], [62, 96], [106, 140], [150, 184], [194, 228]]) for (const [z0, z1] of ZB) block(x0, x1, z0, z1, 17 + Math.floor(r() * 3) * 2);
  for (const [z0, z1] of ZB) block(-26, 6, z0, z1, 20);
  // low building under the walkway; its roof holds the lift machinery
  block(-26, -7, -6, 6, 16, 0, 0xe9dcc4);
  // far filler
  kit.city(scene, [-26, 140, 240, 360], { seed: 4, minH: 12, maxH: 26, cell: 26, fill: 0.85 });
  kit.city(scene, [-26, -360, 240, -140], { seed: 5, minH: 12, maxH: 26, cell: 26, fill: 0.85 });
  kit.city(scene, [240, -360, 560, 360], { seed: 6, minH: 12, maxH: 30, cell: 28, fill: 0.85 });

  // ---------------- the hill (Carmo / Chiado) ----------------
  const hillC = 0xe6d2aa;
  kit.box(scene, [231, HY, 238], hillC, [-29 - 115.5, 0, -200 + 119]);     // x -260..-29, z -200..38
  kit.box(scene, [231, HY, 148], hillC, [-29 - 115.5, 0, 52 + 74]);        // z 52..200
  kit.box(scene, [143, HY, 14], hillC, [-117 - 71.5, 0, 45]);              // stair street top fill x -260..-117
  solid(-260, -1, -200, -29, HY, 38); solid(-260, -1, 52, -29, HY, 200); solid(-260, -1, 38, -117, HY, 52);
  kit.plane(scene, [231, 400], 0xd5c9b0, [-144.5, HY + 0.04, 0]);
  // facades on the hill faces (cliff toward Baixa + both walls of the stair street)
  win.onBox(-29.1, -29, -200, 38, 0, HY, 'X', (x, y, z) => !(Math.abs(z) < 6 && y > HY - 8));
  win.onBox(-29.1, -29, 52, 200, 0, HY, 'X');
  win.onBox(-117, -29, 38, 38.05, 0, HY + 3, 'Z', (x, y) => y > stepY(x) + 1.6);
  win.onBox(-117, -29, 51.95, 52, 0, HY + 3, 'z', (x, y) => y > stepY(x) + 1.6);
  // the stair street: 44 steps, stripes for texture
  const stA = new Geo(), stB = new Geo();
  for (let k = 0; k < 44; k++) {
    const h = (k + 1) * RISE, x = -29 - 2 * k - 1;
    (k % 2 ? stA : stB).box([2, h, 14], [x, h / 2, 45]);
    solid(x - 1, -1, 38, x + 1, h, 52);
  }
  stA.mesh(scene, kit.mat(0xd9d0c0)); stB.mesh(scene, kit.mat(0xc9bfac));
  const rail = new Geo();
  rail.rod([-29, 1.0, 45], [-117, HY + 1.0, 45], 0.07);
  for (let k = 0; k <= 44; k += 4) { const x = -29 - 2 * k; rail.rod([x, stepY(x - 0.5), 45], [x, stepY(x - 0.5) + 1.0, 45], 0.06); }
  for (let k = 2; k < 44; k += 8) for (const z of [38.6, 51.4]) { const x = -29 - 2 * k - 1, y = stepY(x); rail.rod([x, y, z], [x, y + 4.2, z], 0.08); rail.box([0.5, 0.6, 0.5], [x, y + 4.4, z]); }
  rail.mesh(scene, kit.mat(0x3d4247));
  // hilltop houses
  for (let x0 = -250; x0 + 24 <= -88; x0 += 32) for (let z0 = -190; z0 < 190; z0 += 32) {
    if (z0 + 24 > 28 && z0 < 62) continue;
    block(x0, x0 + 24, z0, z0 + 24, 10 + Math.floor(r() * 4) * 2, HY);
  }
  block(-44, -31, 10, 30, 12, HY);
  block(-158, -125, 30, 60, 14, HY); block(-200, -166, 30, 60, 12, HY);
  block(-44, -31, -36, -12, 12, HY);
  // Carmo Convent ruin: side walls and roofless pointed arches
  const conv = new Geo(), CY = HY;
  conv.box([34, 15, 1.2], [-67, CY + 7.5, -36]); conv.box([34, 15, 1.2], [-67, CY + 7.5, -14]);
  conv.box([1.4, 20, 23], [-84, CY + 10, -25]);
  for (let x = -80; x <= -54; x += 6.5) {
    const pts = [[-36, 15], [-34, 19.5], [-30, 23], [-25, 24.5], [-20, 23], [-16, 19.5], [-14, 15]];
    for (let k = 0; k < pts.length - 1; k++) conv.rod([x, CY + pts[k][1], pts[k][0]], [x, CY + pts[k + 1][1], pts[k + 1][0]], 0.55);
  }
  conv.torus(4, 0.5, [-83.2, CY + 13, -25], Math.PI / 2);
  conv.mesh(scene, kit.mat(0xd9ccb0));
  solid(-85, HY, -37, -49, HY + 25, -13);
  // Largo do Carmo: trees + fountain
  for (let n = 0; n < 9; n++) kit.tree(scene, [-48 - (n % 3) * 12, HY, -6 + Math.floor(n / 3) * 7], 1.4);
  kit.box(scene, [4, 1, 4], 0xcfc6b5, [-62, HY, 12]);

  // ---------------- people ----------------
  const pr = rng(29);
  const stairFolk = [];
  for (let n = 0; n < 34; n++) stairFolk.push({ p: kit.person(scene), off: pr() * 88, v: 0.7 + pr() * 0.4, z: 39.5 + pr() * 11 });
  const tired = kit.person(scene, [-80, stepY(-80), 44]);
  const baixaFolk = [];
  for (let n = 0; n < 60; n++) {
    const along = n % 2 ? 'x' : 'z';
    baixaFolk.push({ p: kit.person(scene), along, off: pr() * 200, v: (pr() > 0.5 ? 1 : -1) * (1.0 + pr() * 0.6), lane: along === 'x' ? [-6, 6, 44, 50][n % 4] + pr() * 0.8 : 17 + pr() * 0.6 });
  }
  const hillFolk = [];
  for (let n = 0; n < 22; n++) hillFolk.push({ p: kit.person(scene), cx: -40 - pr() * 40, cz: -8 + pr() * 14, a: pr() * 6, rr: 2 + pr() * 4, v: 0.2 + pr() * 0.3 });
  const queue = [];
  for (let n = 0; n < 44; n++) queue.push(kit.person(scene, [7.2 + (n % 2) * 0.7, 0, 5.5 + n * 1.45]));
  const walkers = [];                            // people crossing the walkway
  for (let n = 0; n < 8; n++) walkers.push(kit.person(scene));

  // ---------------- traffic ----------------
  const trams = [tram(kit, scene), tram(kit, scene)];
  const tramPos = (n, t) => { const z = -130 + ((((n ? 90 : 0) + (n ? -1 : 1) * 7 * t) % 260) + 260) % 260; return [n ? 14.2 : 9.8, z]; };
  const cars = [];
  for (let n = 0; n < 10; n++) cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]), z: n < 7 ? (n % 2 ? 2.6 : -2.6) : (n % 2 ? 43 : 47), v: n % 2 ? -8 : 8, off: n * 37 });

  // ---------------- the lift tower ----------------
  const IRON = kit.mat(0x4b525a, { roughness: 0.6, metalness: 0.3 });
  const tower = new THREE.Group(); scene.add(tower);
  const lat = new Geo();
  for (const x of [-TW, 0, TW]) for (const z of [-TW, 0, TW]) if (x || z) lat.box([x && z ? 0.55 : 0.35, 39, x && z ? 0.55 : 0.35], [x, 19.5, z]);
  const face = (u, y, f) => (f === 0 ? [TW, y, u] : f === 1 ? [-TW, y, u] : f === 2 ? [u, y, TW] : [u, y, -TW]);
  for (let y = 0; y <= 39; y += 3) {
    lat.box([2 * TW, 0.32, 0.3], [0, y, TW]); lat.box([2 * TW, 0.32, 0.3], [0, y, -TW]);
    lat.box([0.3, 0.32, 2 * TW], [TW, y, 0]); lat.box([0.3, 0.32, 2 * TW], [-TW, y, 0]);
    if (y < 39) for (let f = 0; f < 4; f++) for (const [a, b] of [[-TW, 0], [0, TW]]) { lat.rod(face(a, y, f), face(b, y + 3, f), 0.09); lat.rod(face(b, y, f), face(a, y + 3, f), 0.09); }
  }
  for (const z of [-1.85, 1.85]) for (const x of [-2, 2]) lat.rod([x, 0, z], [x, HY + 3.4, z], 0.07);       // guide rails
  // observation deck + cupola (top at 45 m)
  lat.box([10.4, 0.5, 10.4], [0, 39.25, 0]);
  for (const s of [-1, 1]) { lat.box([10.4, 0.12, 0.12], [0, 40.6, 5.1 * s]); lat.box([0.12, 0.12, 10.4], [5.1 * s, 40.6, 0]); }
  for (let k = -5; k <= 5; k += 1.25) for (const s of [-1, 1]) { lat.rod([k, 39.5, 5.1 * s], [k, 40.6, 5.1 * s], 0.04); lat.rod([5.1 * s, 39.5, k], [5.1 * s, 40.6, k], 0.04); }
  for (const [x, z] of [[-2.4, -2.4], [2.4, -2.4], [2.4, 2.4], [-2.4, 2.4]]) lat.rod([x, 39.5, z], [0, 43.6, 0], 0.16);
  lat.box([2.2, 0.3, 2.2], [0, 42.4, 0]);
  lat.rod([0, 43.5, 0], [0, TH, 0], 0.12);
  // spiral stair from the walkway level up to the deck
  for (let k = 0; k < 18; k++) { const a = k * 0.62, y = HY + 1 + k * 0.36; lat.box([1.3, 0.12, 0.45], [-2.4 + Math.cos(a) * 0.7, y, 2.4 + Math.sin(a) * 0.7], -a); }
  lat.mesh(tower, IRON);
  const plinth = kit.box(tower, [8.6, 1.0, 8.6], 0x9c9488, [0, 0, 0]);
  solid(-TW - 0.4, -1, -TW - 0.4, TW + 0.4, 39, TW + 0.4); solid(-5.3, 38.5, -5.3, 5.3, TH + 0.3, 5.3);

  // neo-Gothic dress: per-level arches + tracery rings + crest and pinnacles
  const ORN = kit.mat(0x5d656e, { roughness: 0.55, metalness: 0.35 });
  const orn = [];
  for (let L = 0; L < 13; L++) {
    const g = new Geo(), y = L * 3;
    for (let f = 0; f < 4; f++) {
      const o = f < 2 ? (f === 0 ? 0.16 : -0.16) : 0;
      const oz = f >= 2 ? (f === 2 ? 0.16 : -0.16) : 0;
      for (const c of [-TW / 2, TW / 2]) {
        const pts = [[-1.6, 0.35], [-1.6, 1.4], [-1.15, 2.25], [0, 2.75], [1.15, 2.25], [1.6, 1.4], [1.6, 0.35]];
        const wp = pts.map(([du, dy]) => { const p = face(c + du, y + dy, f); return [p[0] + o, p[1], p[2] + oz]; });
        for (let k = 0; k < wp.length - 1; k++) g.rod(wp[k], wp[k + 1], 0.1, 5);
        const ctr = face(c, y + 1.65, f); g.torus(0.45, 0.07, [ctr[0] + o, ctr[1], ctr[2] + oz], f < 2 ? Math.PI / 2 : 0);
      }
    }
    const m = g.mesh(tower, ORN); m.visible = false; orn.push(m);
  }
  const crest = new Geo();
  for (let k = -4.8; k <= 4.85; k += 1.2) for (const s of [-1, 1]) { crest.cone(0.12, 0.8, [k, 39.5, 5.2 * s], 4); crest.cone(0.12, 0.8, [5.2 * s, 39.5, k], 4); }
  for (const [x, z] of [[-5.2, -5.2], [5.2, -5.2], [5.2, 5.2], [-5.2, 5.2]]) crest.cone(0.3, 2.4, [x, 39.5, z], 6);
  for (const [x, z] of [[-TW, -TW], [TW, -TW], [TW, TW], [-TW, TW]]) crest.cone(0.28, 2.0, [x, HY + 3.2, z], 6);
  const crestM = crest.mesh(tower, ORN); crestM.visible = false; orn.push(crestM);

  // the two cars
  function cabin() {
    const g = new THREE.Group();
    kit.box(g, [3.5, 1.3, 3.1], 0xc08850, [0, 0, 0]);
    kit.box(g, [3.7, 0.35, 3.3], 0x5e3b20, [0, 2.9, 0]);
    for (const x of [-1.7, 1.7]) for (const z of [-1.5, 1.5]) kit.box(g, [0.2, 1.7, 0.2], 0x6b4426, [x, 1.3, z]);
    kit.box(g, [3.45, 1.55, 3.05], 0xbfe1f0, [0, 1.32, 0], { transparent: true, opacity: 0.28, unique: true });
    kit.box(g, [3.3, 0.2, 2.9], 0xffd98a, [0, 2.75, 0], { emissive: 0xffc04a, emissiveIntensity: 0.6 });
    for (let n = 0; n < 3; n++) kit.person(g, [-0.9 + n * 0.9, 0.2, (n % 2 ? 0.5 : -0.4)], 0.95);
    tower.add(g); return g;
  }
  const carA = cabin(), carB = cabin();
  carA.position.set(0, 0.6, 1.85); carB.position.set(0, 0.6, -1.85);

  // walkway (grows from the tower top toward the hill)
  const walk = new THREE.Group(); walk.position.set(-TW, HY, 0); scene.add(walk);
  const wg = new Geo(), WL = 25.2;
  wg.box([WL, 0.45, 3.4], [-WL / 2, -0.22, 0]);
  for (const s of [-1, 1]) {
    wg.box([WL, 0.12, 0.12], [-WL / 2, 1.15, 1.65 * s]);
    wg.box([WL, 0.25, 0.25], [-WL / 2, -2.6, 1.65 * s]);
    for (let x = 0; x >= -WL; x -= 2.1) { wg.rod([x, -2.6, 1.65 * s], [x, 0, 1.65 * s], 0.08); wg.rod([x, 0, 1.65 * s], [x, 1.15, 1.65 * s], 0.04); if (x - 2.1 >= -WL) wg.rod([x, -2.6, 1.65 * s], [x - 2.1, 0, 1.65 * s], 0.07); }
  }
  wg.mesh(walk, IRON);
  solid(-29, HY - 3, -1.9, -TW, HY + 1.4, 1.9, t => t >= T0(11));

  // up arrow (S4) + 45 m dimension (S5) + zigzag road attempt (S3)
  const arrowMat = kit.mat(0xff4a2e, { unique: true, emissive: 0xff4a2e, emissiveIntensity: 0.35 });
  const arrow = new THREE.Group(); scene.add(arrow);
  const aRod = kit.rod(arrow, [0, 0.3, 0], [0, 26, 0], 0.7, 0, { material: arrowMat });
  const aHead = new THREE.Mesh(new THREE.ConeGeometry(2.0, 4.5, 10), arrowMat); arrow.add(aHead);
  const dim = kit.rod(scene, [7, 0, -6], [7, TH, -6], 0.12, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4, unique: true });
  const dimTicks = [kit.box(scene, [1.6, 0.15, 0.15], 0xffffff, [7, 0, -6]), kit.box(scene, [1.6, 0.15, 0.15], 0xffffff, [7, TH, -6])];
  const zz = [[150, 2, -70], [120, 6, 60], [90, 11, -70], [60, 16, 60], [30, 21, -70], [-2, 26, 60], [-29, HY, 30]];
  const zzRods = []; for (let k = 0; k < zz.length - 1; k++) zzRods.push(kit.rod(scene, zz[k], zz[k + 1], 1.2, 0, { material: arrowMat }));
  // blocks the zigzag would bulldoze: flash them red
  const hitMat = kit.mat(0xff6a50, { unique: true, transparent: true, opacity: 0.0, emissive: 0xff3a20, emissiveIntensity: 0.5 });
  const hits = [];
  const segHits = (x0, z0, x1, z1, bx0, bx1, bz0, bz1) => { for (let k = 0; k <= 40; k++) { const x = lerp(x0, x1, k / 40), z = lerp(z0, z1, k / 40); if (x > bx0 && x < bx1 && z > bz0 && z < bz1) return k / 40; } return -1; };
  for (const [x0, x1] of [[-26, 6], [18, 52], [62, 96], [106, 140], [150, 184]]) for (const [z0, z1] of ZB) {
    for (let k = 0; k < zz.length - 1; k++) { const f = segHits(zz[k][0], zz[k][2], zz[k + 1][0], zz[k + 1][2], x0, x1, z0, z1); if (f >= 0) { hits.push({ m: kit.box(scene, [x1 - x0 + 0.6, 23, z1 - z0 + 0.6], 0, [(x0 + x1) / 2, -0.5, (z0 + z1) / 2], { material: hitMat }), k: k + f }); break; } }
  }
  hits.forEach(h => (h.m.castShadow = false));

  // lift machinery on the low building's roof: boiler + chimney + flywheel, later an electric motor
  const mach = new THREE.Group(); scene.add(mach);
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 7, 14), kit.mat(0x3a3f45, { metalness: 0.3, roughness: 0.5 })); boiler.rotation.z = Math.PI / 2; boiler.position.set(-18.5, 19.2, -1.5); boiler.castShadow = true; mach.add(boiler);
  const bands = []; for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.12, 6, 16), kit.mat(0xb08a3c, { metalness: 0.5 })); b.rotation.y = Math.PI / 2; b.position.set(-21 + k * 1.7, 19.2, -1.5); mach.add(b); bands.push(b); }
  const chimney = kit.box(mach, [1.4, 10, 1.4], 0x7a4a36, [-22.5, 17.4, -3.5]);
  const wheel = new THREE.Group(); wheel.position.set(-11.5, 20.6, 2.5); mach.add(wheel);
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.28, 8, 24), kit.mat(0x2e3237, { metalness: 0.4 })));
  for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.22, 0.22), kit.mat(0xb33a2a)); s.rotation.z = k * Math.PI / 6; wheel.add(s); }
  wheel.children.forEach(m => (m.castShadow = true));
  const piston = kit.box(mach, [3.2, 0.7, 0.7], 0x9ea4aa, [-15, 19.9, 2.5], { metalness: 0.5 });
  kit.box(mach, [2.2, 2.6, 1.2], 0x555b61, [-11.5, 17.4, 0.6]);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.6, 14), kit.mat(0x6d5b45)); drum.rotation.x = Math.PI / 2; drum.position.set(-8.8, 19.6, 2.5); mach.add(drum);
  const cableA = kit.rod(mach, [-8.8, 20.7, 2.2], [-2, HY + 3.4, 1.85], 0.06, 0x222222);
  const cableB = kit.rod(mach, [-8.8, 20.7, 2.8], [-2, HY + 3.4, -1.85], 0.06, 0x222222);
  const puffMat = []; const puffs = [];
  for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0xeeeeee, { unique: true, transparent: true, opacity: 0.8 })); m.castShadow = false; scene.add(m); puffs.push(m); }
  const motor = new THREE.Group(); motor.position.set(-15.5, 17.4, 2.5); scene.add(motor);
  kit.box(motor, [3.2, 2.6, 2.4], 0x3f6f9a, [0, 0, 0], { metalness: 0.3 });
  for (let k = 0; k < 5; k++) kit.box(motor, [0.18, 2.7, 2.5], 0x2c4d6b, [-1.3 + k * 0.65, 0, 0]);
  const coil = kit.box(motor, [1.0, 0.8, 2.6], 0xffd23a, [0, 2.6, 0], { unique: true, emissive: 0xffb000, emissiveIntensity: 0.2 });
  const sparks = []; for (let n = 0; n < 10; n++) { const s = kit.box(scene, [0.25, 0.25, 0.25], 0xfff2a0, [0, 0, 0], { unique: true, emissive: 0xffe060, emissiveIntensity: 2 }); s.castShadow = false; sparks.push(s); }
  solid(-26, 15, -6, -7, 23, 6); solid(-23.5, 15, -4.5, -21.5, 27.6, -2.5);

  // Gus
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;

  // ---------------- labels ----------------
  const phew = kit.bubble(scene, 'Phew!', [-80, stepY(-80) + 2.1, 44], 1.4);
  const noRoom = kit.label(scene, 'NO ROOM', [40, 48, 0], 13, { color: '#ff4a2e', stroke: '#ffffff' });
  const l45 = kit.label(scene, '45 m', [8, 35, -6], 4.5);
  const wait = kit.bubble(scene, 'Still waiting…', [7.9, 2.4, 44], 1.6);
  const lCars = kit.label(scene, '2 CARS · 29 EACH', [6, 25, -3], 2.8);
  const qMark = kit.label(scene, '?', [-16.5, 38, 0], 7, { color: '#ff4a2e', stroke: '#ffffff' });
  const lCarmo = kit.label(scene, 'LARGO DO CARMO', [-38, HY + 8, 0], 3.2);
  const lGothic = kit.label(scene, 'NEO-GOTHIC IRON', [4, 50, 0], 3.2);
  const free = kit.bubble(scene, 'Free ride!', [0, 0, 0], 1.6);
  const seriously = kit.bubble(scene, 'Seriously?!', [0, 0, 0], 1.6);
  const lSteam = kit.label(scene, 'STEAM', [-22.5, 30.5, -3.5], 2.6);
  const lElec = kit.label(scene, 'ELECTRIC', [-15.5, 24.5, 2.5], 2.2);
  const title = kit.label(scene, 'SANTA JUSTA LIFT', [-2, 57, 0], 9);
  const sub = kit.label(scene, 'Lisbon · 1902', [-2, 46.5, 0], 4);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.2);
  const allLabels = [phew, noRoom, l45, wait, lCars, qMark, lCarmo, lGothic, free, seriously, lSteam, lElec, title, sub, next];
  allLabels.forEach(o => (o.visible = false));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const osc = (t, ph, per = 9) => 0.6 + (HY - 0.6) * (0.5 - 0.5 * Math.cos(2 * Math.PI * (t - T0(8)) / per + ph));
  const gusY = t => 1.5 + (HY + 1.5 - 1.5) * clamp((t - T0(14) - 0.3) / 4.4);
  const carBUp = t => 0.6 + (HY - 0.6) * prog(t, T0(14) + 0.6, 2.8, ease.inOut);
  sun.target.position.set(0, 0, 0);

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.6));

    // people
    stairFolk.forEach((f, n) => { const x = -31 - ((f.off + f.v * t) % 86); f.p.position.set(x, stepY(x) + Math.abs(Math.sin(t * 6 + n)) * 0.08, f.z); });
    tired.position.y = stepY(-80) + Math.abs(Math.sin(t * 2.5)) * 0.05;
    baixaFolk.forEach((f, n) => {
      const s = ((f.off + f.v * t) % 200 + 200) % 200;
      if (f.along === 'x') f.p.position.set(20 + s * 0.85, Math.abs(Math.sin(t * 7 + n)) * 0.08, f.lane); else f.p.position.set(f.lane, Math.abs(Math.sin(t * 7 + n)) * 0.08, -100 + s);
    });
    hillFolk.forEach(f => { const a = f.a + f.v * t; f.p.position.set(f.cx + Math.cos(a) * f.rr, HY, f.cz + Math.sin(a) * f.rr); });
    const qn = t < T0(6) ? 0 : t < T0(8) + 1 ? 44 : t < T0(9) ? Math.round(lerp(44, 14, prog(t, T0(8) + 1, 3))) : 14;
    queue.forEach((p, n) => { p.visible = n < qn; p.position.x = 7.2 + (n % 2) * 0.7 + Math.sin(t * 3 + n) * 0.06; p.position.y = Math.abs(Math.sin(t * 4 + n * 1.3)) * 0.06; });
    trams.forEach((g, n) => { const [x, z] = tramPos(n, t); g.position.set(x, 0, z); g.rotation.y = n ? Math.PI : 0; });
    cars.forEach(c => { const x = 22 + (((c.off + c.v * t) % 200) + 200) % 200; c.c.position.set(x, 0, c.z); c.c.rotation.y = c.v > 0 ? 0 : Math.PI; });

    // S3 zigzag
    const zOn = t >= T0(3) && t < T0(4);
    const zk = prog(t, T0(3) + 0.3, 3.8, ease.linear) * zzRods.length;
    zzRods.forEach((m, k) => kit.growRod(m, zOn ? clamp(zk - k) : 0));
    hits.forEach(h => { h.m.visible = zOn && zk > h.k; });
    hitMat.opacity = zOn ? 0.55 + 0.25 * Math.sin(t * 14) : 0;
    show(noRoom, t, T0(3) + 3.6, T0(4));

    // S4 arrow
    const aOn = t >= T0(4) && t < T0(5);
    arrow.visible = aOn;
    const ak = prog(t, T0(4) + 0.25, 1.6, ease.out);
    kit.growRod(aRod, ak); aHead.position.set(0, 0.3 + 25.7 * ak + 2.2, 0); aHead.scale.setScalar(Math.max(0.01, ak));
    arrow.rotation.y = t * 2;

    // S5 tower rises (stays from then on)
    const rise = t < T0(5) ? 0 : prog(t, T0(5) + 0.15, 2.3, ease.out);
    tower.visible = rise > 0.001; tower.scale.set(1, Math.max(0.001, rise), 1);
    const dk = t >= T0(5) && t < T0(6) ? prog(t, T0(5) + 1.2, 1.2) : 0;
    dim.visible = dk > 0; kit.growRod(dim, dk); dimTicks.forEach((b, n) => (b.visible = dk > 0 && (n === 0 || dk > 0.98)));
    show(l45, t, at(/45/) ?? T0(5) + 2.4, T0(6));

    // S6.. cars
    carA.visible = t >= T0(6); carB.visible = t >= T0(8);
    if (t < T0(8)) carA.position.y = 0.6 + (HY - 0.6) * prog(t, T0(6) + 0.4, 6, ease.inOut);
    else if (t >= T0(14) && t < T0(15)) { carB.position.y = carBUp(t); carA.position.y = HY + 0.6 - carBUp(t); }
    else { carA.position.y = osc(t, 0, t >= T0(16) ? 6.5 : 9); carB.position.y = osc(t, Math.PI, t >= T0(16) ? 6.5 : 9); }
    if (t >= T0(8) && t < T0(8) + 0.6) kit.popScale(carB, prog(t, T0(8), 0.45, ease.back)); else carB.scale.setScalar(1);
    show(wait, t, T0(6) + 1.4, T0(7));
    show(lCars, t, (at(/29/) ?? T0(8) + 3) - 0.6, T0(9));

    // S9 gap, S11 walkway
    show(qMark, t, T0(9) + 1.0, T0(10) + 0.4);
    const wk = t < T0(11) ? 0 : prog(t, T0(11) + 0.2, 1.8, ease.out);
    walk.visible = wk > 0.001; walk.scale.set(Math.max(0.001, wk), 1, 1);
    walkers.forEach((p, n) => { const u = ((t - T0(11) - 2.0) * 0.12 + n / 8) % 1; p.visible = t > T0(11) + 2.0 + n * 0.25 && t < T0(12); p.position.set(-TW - 1 - u * 23.5, HY, (n % 2 ? 0.7 : -0.7)); });
    show(lCarmo, t, T0(11) + 2.2, T0(12));

    // S13 gothic dress (stays)
    orn.forEach((m, L) => { const ta = T0(13) + 0.3 + L * 0.28; m.visible = t >= ta; if (m.visible) { const k = prog(t, ta, 0.4, ease.back); m.scale.set(1, Math.max(0.01, k), 1); m.position.y = (1 - k) * L * 3; } });
    show(lGothic, t, T0(13) + 2.6, T0(14));

    // S15 steam -> S16 electric
    mach.visible = t >= T0(15) - 0.05;
    const steamK = t < T0(15) - 0.5 ? 0 : 1 - prog(t, T0(16) + 0.6, 1.2);
    puffs.forEach((m, n) => {
      const ph = ((t * 0.55 + n / puffs.length) % 1);
      m.visible = steamK > 0.01 && t >= T0(15) - 0.5 && t < T0(17);
      m.position.set(-22.5 + ph * 5 + Math.sin(n * 3 + t) * 0.6, 27.6 + ph * 12, -3.5 - ph * 2);
      m.scale.setScalar((0.6 + ph * 2.4) * steamK); m.material.opacity = 0.85 * (1 - ph);
    });
    const spin = t * (t >= T0(16) ? 5.5 : 3.2);
    wheel.rotation.z = -spin; drum.rotation.y = spin * 1.4;
    piston.position.x = -15 + Math.cos(spin) * 1.1 * (t < T0(16) + 1.2 ? 1 : 0);
    const mOn = t >= T0(16) + 0.9;
    motor.visible = mOn; if (mOn) kit.popScale(motor, prog(t, T0(16) + 0.9, 0.5, ease.back));
    boiler.visible = !mOn; bands.forEach(b => (b.visible = !mOn)); chimney.visible = !mOn || true;
    coil.material.emissiveIntensity = mOn ? 0.8 + 1.2 * Math.abs(Math.sin(t * 9)) : 0.2;
    sparks.forEach((s, n) => { const ph = (t * 2.2 + n * 0.37) % 1; s.visible = mOn && t < T0(17) && ph < 0.6; s.position.set(-15.5 + Math.cos(n * 2.1 + t * 3) * (1 + ph * 2.2), 20.4 + ph * 2.5, 2.5 + Math.sin(n * 1.7 + t * 3) * (1 + ph * 2)); });
    show(lSteam, t, T0(15) + 2.0, T0(16));
    show(lElec, t, T0(16) + 1.4, T0(17));

    // Gus: S14 flies up beside the tower and loses the race; S18 perched on the deck
    let gOn = false;
    if (t >= T0(14) && t < T0(15)) {
      gOn = true; const gy = gusY(t);
      gus.position.set(5.6 + Math.sin(t * 5) * 0.25, gy + Math.sin(t * 9) * 0.3, -6.6); gus.rotation.set(0, Math.PI * 0.75, 0.25); gus.userData.flap(t, true);
      free.position.set(gus.position.x + 0.3, gus.position.y + 2.0, gus.position.z); show(free, t, T0(14) + 0.15, T0(14) + 1.9);
      seriously.position.set(gus.position.x + 0.3, gus.position.y + 2.0, gus.position.z); show(seriously, t, T0(14) + 4.8, T0(15));
    } else { free.visible = false; seriously.visible = false; }
    if (t >= T0(18)) {
      gOn = true; const k = prog(t, T0(18), 0.9, ease.out);
      gus.position.set(5.1 + lerp(6, 0, k), 40.62 + lerp(5, 0, k), 1.5); gus.rotation.set(0, -0.6 + Math.sin(t * 2) * 0.2 * k, 0); gus.userData.flap(t, k < 0.97);
    }
    gus.visible = gOn;
    next.position.set(5.6, 43.2, 1.5); show(next, t, T0(18) + 1.0, 1e9);

    // titles
    show(title, t, T0(17) + 0.6, T0(18));
    show(sub, t, T0(17) + 1.1, T0(18));
    show(phew, t, T0(2) + 0.1, T0(3));
  });

  // ---------------- camera ----------------
  const dir = withBandGuard(withFollow(new Director(camera, { push: 0.08, drift: 0.1 })), scene);
  // S0 hook: race up the stair street between the facades
  dir.follow(0, (t, u) => { const x = -12 - 100 * u, y = 4 + 32 * u; return { pos: [x, y, 45], look: [x - 30, y + 3 - 8 * u, 45] }; });
  // S1 side view of the climbers
  dir.follow(T0(1), (t, u) => { const x = -46 - 18 * u; return { pos: [x, stepY(x) + 4.6, 49.5], look: [x - 9, stepY(x - 9) + 1.0, 42] }; });
  // S2 close on the tired climber
  dir.add({ t0: T0(2), from: { pos: [-73.5, 23.6, 49.5], look: [-80, 20.0, 44] }, to: { pos: [-76.5, 21.8, 48.2], look: [-80, 19.9, 44] }, push: 0, drift: 0.05 });
  // S3 orbit high over the Baixa grid while the zigzag tries to fit
  dir.add({ t0: T0(3), orbit: { center: [50, 0, 0], radius: 135, radius2: 105, height: 105, height2: 80, a0: 1.0, a1: -0.1, lookY: 8 }, push: 0, drift: 0 });
  // S4 street level, arrow shoots up
  dir.add({ t0: T0(4), from: { pos: [14, 6.5, 6], look: [0, 8, 0] }, to: { pos: [11.5, 11, -4], look: [0, 25, 0] }, push: 0.04, drift: 0.06 });
  // S5 tower rises (camera in Rua de Santa Justa)
  dir.add({ t0: T0(5), from: { pos: [36, 5, 4], look: [0, 9, 0] }, to: { pos: [24, 38, -2.5], look: [0, 36, 0] }, push: 0, drift: 0.05 });
  // S6 along the queue on Rua do Ouro
  dir.add({ t0: T0(6), from: { pos: [12.5, 7.5, 74], look: [7, 1.5, 56] }, to: { pos: [13, 9.5, 14], look: [3, 8, -1] }, ease: ease.linear, push: 0, drift: 0.04 });
  // S7-S8 two cars through the lattice
  dir.add({ t0: T0(7), from: { pos: [16, 9, 15], look: [0, 11, 0] }, to: { pos: [15.5, 25, -14], look: [0, 22, 0] }, push: 0.04, drift: 0.06 });
  // S9 the gap between tower top and hill
  dir.add({ t0: T0(9), from: { pos: [-6, 47, 44], look: [-15, 31, 0] }, to: { pos: [-12, 41, 33], look: [-15, 32, 0] } });
  // S10-S11 walkway bridges the gap
  dir.add({ t0: T0(10), from: { pos: [5, 41, 21], look: [-8, 32, 0] }, to: { pos: [-21, 37, 15.5], look: [-27, 32.5, 0] }, push: 0.03, drift: 0.05 });
  // S12-S13 climb close along the lattice while the arches appear
  dir.add({ t0: T0(12), from: { pos: [11.5, 7, 7.5], look: [3.8, 9, 0] }, to: { pos: [10, 42, -6], look: [3.8, 43, 0] }, ease: ease.linear, push: 0, drift: 0.04 });
  // S14 Gus vs the lift (follow)
  dir.follow(T0(14), t => { const gy = gusY(t); return { pos: [16, Math.max(7.5, gy + 3.5), -10.5], look: [2, gy + 1.5, -4.5] }; });
  // S15 steam machinery from the south
  dir.add({ t0: T0(15), from: { pos: [-3, 30, -16], look: [-18, 25, -2] }, to: { pos: [-10, 28, -12.5], look: [-18, 25.5, -2] }, push: 0, drift: 0.08 });
  // S16 electric from the north, tower and cars in view
  dir.add({ t0: T0(16), from: { pos: [-3, 27.5, 13], look: [-14, 20.5, 1] }, to: { pos: [-10, 25.5, 9.5], look: [-14, 20.5, 1] }, push: 0, drift: 0.08 });
  // S17 golden hero
  dir.add({ t0: T0(17), from: { pos: [100, 64, -95], look: [-6, 30, 0] }, to: { pos: [40, 45, -38], look: [-6, 33, 0] }, ease: ease.inOut, push: 0, drift: 0.12 });
  // S18 Gus on the deck, orbiting
  dir.add({ t0: T0(18), orbit: { center: [5.1, 41.4, 1.5], radius: 9, radius2: 6.5, height: 2.6, height2: 1.6, a0: 0.6, a1: 2.0, lookY: 0 }, push: 0, drift: 0 });

  dir.punch([T0(2), at(/45/), T0(7), at(/29/), T0(10), T0(12), at(/beaten/), T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(2) + 0.1, T0(3) + 3.6, at(/45/) ?? T0(5) + 2.4, T0(6) + 1.4, (at(/29/) ?? T0(8) + 3) - 0.6, T0(9) + 1.0, T0(11) + 2.2, T0(13) + 2.6, T0(14) + 0.15, T0(14) + 4.8, T0(15) + 2.0, T0(16) + 1.4, T0(17) + 0.6, T0(18) + 1.0].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(5) + 2.2, type: 'thud' }, { t: T0(11) + 1.9, type: 'ding' }, { t: T0(14) + 3.4, type: 'ding' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  win.build(scene);

  // ---------------- self-check: camera never inside geometry, view never blocked right in front ----------------
  const meshes = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !puffs.includes(o)) meshes.push(o); });
  const visChain = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const fwd = new THREE.Vector3(), bad = [], blocked = [];
  for (let t = 0; t < DUR; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t); scene.updateMatrixWorld(true);
    const p = camera.position;
    for (const [b, act] of solids) if ((!act || act(t)) && b.clone().expandByScalar(0.8).containsPoint(p)) { bad.push(t.toFixed(2)); break; }
    for (let n = 0; n < 2; n++) { const [x, z] = tramPos(n, t); if (Math.abs(p.x - x) < 2.2 && Math.abs(p.z - z) < 5.4 && p.y < 6.3) bad.push(t.toFixed(2) + 'tram'); }
    if (Math.round(t * 20) % 4 === 0) {
      camera.getWorldDirection(fwd); const ahead = p.clone().addScaledVector(fwd, 2.5);
      if (!kit.isClear(meshes.filter(visChain), [p.x, p.y, p.z], [ahead.x, ahead.y, ahead.z], 0)) blocked.push(t.toFixed(2));
    }
  }
  if (bad.length) console.error('santa-justa: camera inside geometry at ' + bad.join(','));
  if (blocked.length) console.error('santa-justa: view blocked within 2.5 m at ' + blocked.join(','));
  console.error(`santa-justa: ${meshes.length} meshes, ${win.m.length} windows, ${hits.length} zigzag hits, clip-check ${bad.length ? 'FAIL' : 'ok'}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
